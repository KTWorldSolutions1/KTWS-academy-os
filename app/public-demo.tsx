import {useEffect} from 'react';
import Academy from './workspace';

export default function PublicDemo(){
 useEffect(()=>{
  document.title='Academy OS · Full leadership walkthrough';
 },[]);
 const requested=new URLSearchParams(window.location.search).get('view');
 return <Academy publicTour initialDemoPage={requested==='school-transfers'?requested:undefined}/>;
}
