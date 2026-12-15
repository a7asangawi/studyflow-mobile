import React, {useEffect, useMemo, useState} from 'react';
import {Alert, FlatList, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {NavigationContainer, DarkTheme, DefaultTheme} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {Home, ListChecks, CalendarDays, GraduationCap, Settings, Plus, Trash2, CheckCircle2, Circle, Bell, BookOpen, Clock3} from 'lucide-react-native';

type Task = {id:string; title:string; category:string; due?:string; done:boolean};
type Exam = {id:string; subject:string; date:string; notes?:string};
type Store = {tasks:Task[]; exams:Exam[]; dark:boolean; reminders:boolean; studentName:string};
const KEY='studyflow-v1';
const initial:Store={tasks:[
 {id:'1',title:'Review today’s lecture',category:'Studying',done:false},
 {id:'2',title:'Complete programming exercises',category:'Assignment',done:false},
 {id:'3',title:'Prepare for the next exam',category:'Exam',done:true}
],exams:[],dark:false,reminders:true,studentName:'Student'};
const Tab=createBottomTabNavigator();
const palette=(dark:boolean)=>dark?{bg:'#0B1424',card:'#142238',text:'#F3F6FC',muted:'#A8B5C9',line:'#263750',primary:'#82B9FF',soft:'#1B3554'}:{bg:'#F4F7FC',card:'#FFFFFF',text:'#172B4D',muted:'#718096',line:'#E4EAF2',primary:'#2563EB',soft:'#EAF2FF'};
function AppInner(){
 const [data,setData]=useState<Store>(initial);
 const [ready,setReady]=useState(false);
 const c=palette(data.dark);
 useEffect(()=>{(async()=>{try{const raw=await AsyncStorage.getItem(KEY);if(raw)setData({...initial,...JSON.parse(raw)});}catch{}setReady(true);})();},[]);
 useEffect(()=>{if(ready)AsyncStorage.setItem(KEY,JSON.stringify(data)).catch(()=>{});},[data,ready]);
 useEffect(()=>{Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowAlert:true,shouldPlaySound:true,shouldSetBadge:false,shouldShowBanner:true,shouldShowList:true})});},[]);
 const completed=data.tasks.filter(t=>t.done).length;
 const progress=data.tasks.length?Math.round(completed/data.tasks.length*100):0;
 const updateTask=(id:string,patch:Partial<Task>)=>setData(d=>({...d,tasks:d.tasks.map(t=>t.id===id?{...t,...patch}:t)}));
 const removeTask=(id:string)=>setData(d=>({...d,tasks:d.tasks.filter(t=>t.id!==id)}));
 const addTask=(title:string,category:string,due:string)=>{if(!title.trim())return;setData(d=>({...d,tasks:[{id:Date.now().toString(),title:title.trim(),category,due:due||undefined,done:false},...d.tasks]}));};
 const addExam=(subject:string,date:string,notes:string)=>{if(!subject.trim()||!date.trim()){Alert.alert('Missing information','Enter an exam subject and date.');return;}setData(d=>({...d,exams:[...d.exams,{id:Date.now().toString(),subject:subject.trim(),date,notes}].sort((a,b)=>a.date.localeCompare(b.date))}));};
 const scheduleReminder=async(title:string,body:string,date?:string)=>{
   if(!data.reminders){Alert.alert('Reminders are off','Turn on reminders in Settings first.');return;}
   const permission=await Notifications.requestPermissionsAsync();
   if(!permission.granted){Alert.alert('Permission needed','Allow notifications in your device settings.');return;}
   let trigger:any={seconds:5};
   if(date && /^\d{4}-\d{2}-\d{2}$/.test(date)){const d=new Date(date+'T09:00:00');if(d.getTime()>Date.now())trigger=d;}
   await Notifications.scheduleNotificationAsync({content:{title,body},trigger});
   Alert.alert('Reminder scheduled','You’ll receive a notification on this device.');
 };
 const common={data,setData,c,addTask,addExam,updateTask,removeTask,scheduleReminder,progress,completed};
 function Dashboard(){const next=[...data.exams].filter(e=>e.date>=new Date().toISOString().slice(0,10)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 return <ScrollView style={{backgroundColor:c.bg}} contentContainerStyle={s.page}>
  <Text style={[s.eyebrow,{color:c.muted}]}>YOUR STUDENT SPACE</Text><Text style={[s.heading,{color:c.text}]}>Hello, {data.studentName} 👋</Text><Text style={[s.sub,{color:c.muted}]}>Make today count. One step at a time.</Text>
  <View style={[s.hero,{backgroundColor:'#17365D'}]}><Text style={s.heroLabel}>STUDY PROGRESS</Text><Text style={s.heroNum}>{progress}%</Text><View style={s.track}><View style={[s.fill,{width:`${progress}%`} as any]}/></View><Text style={s.heroSmall}>{completed} of {data.tasks.length} tasks completed</Text></View>
  <View style={s.stats}><View style={[s.stat,{backgroundColor:c.card}]}><Text style={[s.statNum,{color:c.text}]}>{data.tasks.filter(t=>!t.done).length}</Text><Text style={[s.statLabel,{color:c.muted}]}>Tasks left</Text></View><View style={[s.stat,{backgroundColor:c.card}]}><Text style={[s.statNum,{color:c.text}]}>{data.exams.length}</Text><Text style={[s.statLabel,{color:c.muted}]}>Exams planned</Text></View></View>
  <Text style={[s.section,{color:c.text}]}>Today’s focus</Text>
  {data.tasks.filter(t=>!t.done).slice(0,3).map(t=><View key={t.id} style={[s.rowCard,{backgroundColor:c.card,borderColor:c.line}]}><BookOpen color={c.primary} size={19}/><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text}]}>{t.title}</Text><Text style={[s.muted,{color:c.muted}]}>{t.category}</Text></View></View>)}
  {next&&<View style={[s.rowCard,{backgroundColor:c.card,borderColor:c.line,marginTop:16}]}><GraduationCap color={c.primary}/><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text}]}>Next exam: {next.subject}</Text><Text style={[s.muted,{color:c.muted}]}>{next.date}</Text></View></View>}
  </ScrollView>}
 function Tasks(){const [title,setTitle]=useState('');const [category,setCategory]=useState('Studying');const [due,setDue]=useState('');
 return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:c.bg}}><ScrollView contentContainerStyle={s.page}>
  <Text style={[s.heading,{color:c.text}]}>My tasks</Text><Text style={[s.sub,{color:c.muted}]}>Keep track of what needs to get done.</Text>
  <View style={[s.form,{backgroundColor:c.card,borderColor:c.line}]}><Text style={[s.label,{color:c.text}]}>NEW TASK</Text><TextInput value={title} onChangeText={setTitle} placeholder="What do you need to do?" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/>
  <TextInput value={category} onChangeText={setCategory} placeholder="Category (e.g. Studying)" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/>
  <TextInput value={due} onChangeText={setDue} placeholder="Due date (YYYY-MM-DD, optional)" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/>
  <TouchableOpacity style={s.primaryBtn} onPress={()=>{addTask(title,category||'General',due);setTitle('');setDue('');}}><Plus color="#fff" size={18}/><Text style={s.primaryText}>Add task</Text></TouchableOpacity></View>
  {data.tasks.map(t=><View key={t.id} style={[s.taskCard,{backgroundColor:c.card,borderColor:c.line}]}><TouchableOpacity onPress={()=>updateTask(t.id,{done:!t.done})}>{t.done?<CheckCircle2 color="#16A36A" size={23}/>:<Circle color={c.muted} size={23}/>}</TouchableOpacity><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text,textDecorationLine:t.done?'line-through':'none'}]}>{t.title}</Text><Text style={[s.muted,{color:c.muted}]}>{t.category}{t.due?` · Due ${t.due}`:''}</Text></View><TouchableOpacity onPress={()=>removeTask(t.id)}><Trash2 color="#D45A65" size={19}/></TouchableOpacity></View>)}
  </ScrollView></KeyboardAvoidingView>}
 function Exams(){const [subject,setSubject]=useState('');const [date,setDate]=useState('');const [notes,setNotes]=useState('');
 return <ScrollView contentContainerStyle={s.page} style={{backgroundColor:c.bg}}><Text style={[s.heading,{color:c.text}]}>Exam planner</Text><Text style={[s.sub,{color:c.muted}]}>Add your exams and stay prepared.</Text>
 <View style={[s.form,{backgroundColor:c.card,borderColor:c.line}]}><Text style={[s.label,{color:c.text}]}>ADD AN EXAM</Text><TextInput value={subject} onChangeText={setSubject} placeholder="Course or subject" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/><TextInput value={date} onChangeText={setDate} placeholder="Exam date (YYYY-MM-DD)" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/><TextInput value={notes} onChangeText={setNotes} placeholder="Notes (optional)" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/><TouchableOpacity style={s.primaryBtn} onPress={()=>{addExam(subject,date,notes);setSubject('');setDate('');setNotes('');}}><Plus color="#fff" size={18}/><Text style={s.primaryText}>Add exam</Text></TouchableOpacity></View>
 {data.exams.map(e=>{const days=Math.ceil((new Date(e.date+'T00:00:00').getTime()-new Date().setHours(0,0,0,0))/86400000);return <View key={e.id} style={[s.examCard,{backgroundColor:c.card,borderColor:c.line}]}><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text}]}>{e.subject}</Text><Text style={[s.muted,{color:c.muted}]}>{e.date}{e.notes?` · ${e.notes}`:''}</Text><Text style={{color:c.primary,fontWeight:'700',marginTop:8}}>{days<0?'Past exam':days===0?'Today':`${days} days left`}</Text></View><TouchableOpacity onPress={()=>scheduleReminder(`Exam reminder: ${e.subject}`,`Your exam is scheduled for ${e.date}.`,e.date)}><Bell color={c.primary}/></TouchableOpacity><TouchableOpacity onPress={()=>setData(d=>({...d,exams:d.exams.filter(x=>x.id!==e.id)}))}><Trash2 color="#D45A65"/></TouchableOpacity></View>})}
 </ScrollView>}
 function Calendar(){const items=[...data.tasks.filter(t=>t.due).map(t=>({id:t.id,date:t.due!,title:t.title,kind:'Task'})),...data.exams.map(e=>({id:e.id,date:e.date,title:e.subject,kind:'Exam'}))].sort((a,b)=>a.date.localeCompare(b.date));
 return <ScrollView style={{backgroundColor:c.bg}} contentContainerStyle={s.page}><Text style={[s.heading,{color:c.text}]}>Study calendar</Text><Text style={[s.sub,{color:c.muted}]}>Your dated tasks and exams in one place.</Text>{items.length===0?<View style={[s.empty,{backgroundColor:c.card}]}><CalendarDays color={c.primary} size={32}/><Text style={[s.taskTitle,{color:c.text}]}>Your calendar is clear</Text><Text style={[s.muted,{color:c.muted}]}>Add due dates to tasks or exams to see them here.</Text></View>:items.map(i=><View key={i.id} style={[s.rowCard,{backgroundColor:c.card,borderColor:c.line}]}><View style={[s.datePill,{backgroundColor:c.soft}]}><Text style={{color:c.primary,fontWeight:'800'}}>{i.date.slice(8,10)}</Text><Text style={{color:c.primary,fontSize:10}}>{i.date.slice(5,7)}</Text></View><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text}]}>{i.title}</Text><Text style={[s.muted,{color:c.muted}]}>{i.kind} · {i.date}</Text></View></View>)}</ScrollView>}
 function SettingsScreen(){const [name,setName]=useState(data.studentName);return <ScrollView contentContainerStyle={s.page} style={{backgroundColor:c.bg}}><Text style={[s.heading,{color:c.text}]}>Settings</Text><Text style={[s.sub,{color:c.muted}]}>Make StudyFlow yours.</Text><View style={[s.form,{backgroundColor:c.card,borderColor:c.line}]}><Text style={[s.label,{color:c.text}]}>STUDENT NAME</Text><TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.line}]}/><TouchableOpacity style={s.primaryBtn} onPress={()=>{setData(d=>({...d,studentName:name.trim()||'Student'}));Alert.alert('Saved','Your name has been updated.')}}><Text style={s.primaryText}>Save name</Text></TouchableOpacity></View><View style={[s.settingRow,{backgroundColor:c.card}]}><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text}]}>Dark mode</Text><Text style={[s.muted,{color:c.muted}]}>Use a darker appearance</Text></View><Switch value={data.dark} onValueChange={v=>setData(d=>({...d,dark:v}))}/></View><View style={[s.settingRow,{backgroundColor:c.card}]}><View style={{flex:1}}><Text style={[s.taskTitle,{color:c.text}]}>Reminders</Text><Text style={[s.muted,{color:c.muted}]}>Allow local study notifications</Text></View><Switch value={data.reminders} onValueChange={v=>setData(d=>({...d,reminders:v}))}/></View><Text style={[s.muted,{marginTop:20}]}>Your tasks and exams are stored on this device. This starter app does not yet sync between devices or provide cloud login.</Text></ScrollView>}
 if(!ready)return <SafeAreaView style={{flex:1,backgroundColor:c.bg,justifyContent:'center',alignItems:'center'}}><Text style={{color:c.text}}>Loading StudyFlow…</Text></SafeAreaView>;
 return <NavigationContainer theme={data.dark?DarkTheme:DefaultTheme}><StatusBar barStyle={data.dark?'light-content':'dark-content'}/><Tab.Navigator screenOptions={{headerShown:false,tabBarActiveTintColor:c.primary,tabBarInactiveTintColor:c.muted,tabBarStyle:{backgroundColor:c.card,borderTopColor:c.line,height:64,paddingBottom:8,paddingTop:7},tabBarLabelStyle:{fontSize:11,fontWeight:'600'}}}>
 <Tab.Screen name="Home" component={Dashboard} options={{tabBarIcon:({color,size})=><Home color={color} size={size}/>}}/>
 <Tab.Screen name="Tasks" component={Tasks} options={{tabBarIcon:({color,size})=><ListChecks color={color} size={size}/>}}/>
 <Tab.Screen name="Exams" component={Exams} options={{tabBarIcon:({color,size})=><GraduationCap color={color} size={size}/>}}/>
 <Tab.Screen name="Calendar" component={Calendar} options={{tabBarIcon:({color,size})=><CalendarDays color={color} size={size}/>}}/>
 <Tab.Screen name="Settings" component={SettingsScreen} options={{tabBarIcon:({color,size})=><Settings color={color} size={size}/>}}/>
 </Tab.Navigator></NavigationContainer>;
}
const s=StyleSheet.create({
 page:{padding:20,paddingBottom:40},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1.6,marginTop:8},heading:{fontSize:29,fontWeight:'800',marginTop:7},sub:{fontSize:14,lineHeight:21,marginTop:5,marginBottom:20},hero:{borderRadius:22,padding:22,marginBottom:15},heroLabel:{color:'#BFD7F6',fontSize:11,fontWeight:'800',letterSpacing:1},heroNum:{color:'#fff',fontSize:43,fontWeight:'800',marginTop:8},track:{height:8,backgroundColor:'#355477',borderRadius:10,marginTop:8,overflow:'hidden'},fill:{height:8,backgroundColor:'#70D6B1',borderRadius:10},heroSmall:{color:'#DCE8F8',fontSize:12,marginTop:9},stats:{flexDirection:'row',gap:12},stat:{flex:1,padding:18,borderRadius:17},statNum:{fontSize:26,fontWeight:'800'},statLabel:{fontSize:12,marginTop:3},section:{fontSize:18,fontWeight:'800',marginTop:25,marginBottom:10},rowCard:{borderWidth:1,borderRadius:16,padding:15,marginTop:9,flexDirection:'row',alignItems:'center',gap:13},taskTitle:{fontSize:14,fontWeight:'700'},muted:{fontSize:12,marginTop:4},form:{padding:17,borderRadius:18,borderWidth:1,marginBottom:18},label:{fontSize:10,fontWeight:'800',letterSpacing:1.2,marginBottom:10},input:{borderWidth:1,borderRadius:11,paddingHorizontal:13,paddingVertical:12,fontSize:14,marginBottom:10},primaryBtn:{backgroundColor:'#2563EB',borderRadius:12,padding:14,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8},primaryText:{color:'#fff',fontWeight:'800'},taskCard:{borderWidth:1,borderRadius:15,padding:14,marginBottom:9,flexDirection:'row',alignItems:'center',gap:12},examCard:{borderWidth:1,borderRadius:16,padding:16,marginBottom:10,flexDirection:'row',alignItems:'center',gap:14},empty:{padding:25,borderRadius:18,alignItems:'center',gap:10},datePill:{width:48,height:48,borderRadius:12,alignItems:'center',justifyContent:'center'},settingRow:{padding:17,borderRadius:15,marginBottom:10,flexDirection:'row',alignItems:'center'}
});
export default function App(){return <AppInner/>;}
