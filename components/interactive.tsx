import { useEffect, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, runOnJS } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";
import { Pressable } from "@/components/pressable";
import { useColors } from "@/hooks/use-colors";

export function AnimatedCounter({value,color}:{value:number;color:string}){
 const [shown,setShown]=useState(0);
 useEffect(()=>{let f=0;const start=Date.now();const tick=()=>{const p=Math.min(1,(Date.now()-start)/700);setShown(Math.round(value*(1-Math.pow(1-p,3))));if(p<1)f=requestAnimationFrame(tick)};tick();return()=>cancelAnimationFrame(f)},[value]);
 return <Text style={{color,fontSize:24,fontWeight:"900"}}>{shown}</Text>;
}
export function ProgressSteps({step,total=5,label}:{step:number;total?:number;label:string}){
 const colors=useColors();const w=useSharedValue(0);
 useEffect(()=>{w.value=withTiming(((step+1)/total)*100,{duration:650})},[step,total,w]);
 const style=useAnimatedStyle(()=>({width:`${w.value}%` as never}));
 return <View accessibilityLabel={label}><View style={[styles.track,{backgroundColor:colors.border}]}><Animated.View style={[styles.fill,{backgroundColor:colors.primary},style]}/></View><Text style={{color:colors.muted,fontSize:11,marginTop:5,fontWeight:"800"}}>{label} • etapa {step+1}/{total}</Text></View>;
}
export function PollBars({options,onVote}:{options:{id:string;label:string;votes:number}[];onVote?:(id:string)=>void}){
 const colors=useColors();const total=Math.max(1,options.reduce((a,o)=>a+o.votes,0));const [voted,setVoted]=useState<string|null>(null);
 return <View style={{gap:8}}>{options.map(o=>{const pct=Math.round(o.votes/total*100);return <Pressable key={o.id} onPress={()=>{setVoted(o.id);void Haptics.selectionAsync();onVote?.(o.id)}} style={[styles.poll,{borderColor:voted===o.id?colors.primary:colors.border,backgroundColor:colors.surface}]}><View style={[styles.pollFill,{width:`${pct}%`,backgroundColor:colors.primary+"22"}]}/><Text style={{color:colors.foreground,fontWeight:"800",flex:1}}>{o.label}</Text><Text style={{color:colors.primary,fontWeight:"900"}}>{pct}%</Text></Pressable>})}</View>;
}
export function SwipeModeration({children,onApprove,onReject}:{children:React.ReactNode;onApprove:()=>void;onReject:()=>void}){
 const x=useSharedValue(0);const colors=useColors();
 const gesture=Gesture.Pan().onUpdate(e=>{x.value=e.translationX}).onEnd(e=>{if(e.translationX>90){runOnJS(onApprove)()}else if(e.translationX<-90){runOnJS(onReject)()}x.value=withSpring(0)});
 const style=useAnimatedStyle(()=>({transform:[{translateX:x.value},{rotate:`${x.value/28}deg`}]}));
 return <View><Text style={{color:colors.muted,fontSize:11,fontWeight:"800",marginBottom:6}}>← recusar/avançar • aprovar/concluir →</Text><GestureDetector gesture={gesture}><Animated.View style={style}>{children}</Animated.View></GestureDetector></View>;
}
export function BottomSheet({visible,title,onClose,children}:{visible:boolean;title:string;onClose:()=>void;children:React.ReactNode}){
 const colors=useColors();const y=useSharedValue(320);
 useEffect(()=>{if(visible)y.value=withSpring(0)},[visible,y]);
 const style=useAnimatedStyle(()=>({transform:[{translateY:y.value}]}));
 return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><Pressable style={styles.backdrop} onPress={onClose}><Animated.View style={[styles.sheet,{backgroundColor:colors.surface},style]}><View style={[styles.handle,{backgroundColor:colors.border}]}/><Text style={{color:colors.foreground,fontSize:18,fontWeight:"900",marginBottom:12}}>{title}</Text>{children}</Animated.View></Pressable></Modal>;
}
export function EmptyState({emoji,title,text,action,onAction}:{emoji:string;title:string;text:string;action?:string;onAction?:()=>void}){
 const colors=useColors();return <View style={[styles.empty,{backgroundColor:colors.surface,borderColor:colors.border}]}><Text style={{fontSize:42}}>{emoji}</Text><Text style={{color:colors.foreground,fontWeight:"900",fontSize:16}}>{title}</Text><Text style={{color:colors.muted,textAlign:"center"}}>{text}</Text>{action&&<Pressable onPress={onAction} style={[styles.btn,{backgroundColor:colors.primary}]}><Text style={{color:"#fff",fontWeight:"900"}}>{action}</Text></Pressable>}</View>;
}
export function OnboardingCard({step}:{step:number}){
 const colors=useColors();const items=[["🏠","Seu bairro vivo","Avisos, pedidos e prioridades num só lugar."],["🛠️","Peça e acompanhe","Foto, endereço e progresso em tempo real."],["🗳️","Participe","Vote e ajude a definir prioridades."]];
 const [e,t,d]=items[Math.min(step,2)];
 return <View style={[styles.empty,{backgroundColor:colors.primary+"12",borderColor:colors.primary+"44"}]}><Text style={{fontSize:40}}>{e}</Text><Text style={{color:colors.foreground,fontWeight:"900"}}>{t}</Text><Text style={{color:colors.muted,textAlign:"center"}}>{d}</Text></View>;
}
const styles=StyleSheet.create({track:{height:8,borderRadius:99,overflow:"hidden"},fill:{height:"100%",borderRadius:99},poll:{minHeight:48,borderWidth:1,borderRadius:16,padding:12,flexDirection:"row",alignItems:"center",overflow:"hidden"},pollFill:{position:"absolute",left:0,top:0,bottom:0},backdrop:{flex:1,backgroundColor:"#0008",justifyContent:"flex-end"},sheet:{borderTopLeftRadius:28,borderTopRightRadius:28,padding:20,paddingBottom:34},handle:{width:44,height:5,borderRadius:99,alignSelf:"center",marginBottom:14},empty:{borderWidth:1,borderRadius:24,padding:22,alignItems:"center",gap:8},btn:{borderRadius:999,paddingHorizontal:18,paddingVertical:11,marginTop:6}});
