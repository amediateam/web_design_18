'use client';
import {useEffect} from 'react';
export default function ProfileGate({defaultProfile}:{defaultProfile:string}){
 useEffect(()=>{const p=new URLSearchParams(window.location.search).get('recovery');document.documentElement.dataset.recoveryProfile=p&&['baseline','type','geometry'].includes(p)?p:defaultProfile},[defaultProfile]);
 return null;
}
