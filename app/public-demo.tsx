import {useEffect} from 'react';
import Academy from './workspace';

export default function PublicDemo(){
 useEffect(()=>{
  document.title='Academy OS · Full leadership walkthrough';
 },[]);
 return <Academy publicTour/>;
}
