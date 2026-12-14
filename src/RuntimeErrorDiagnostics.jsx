import React,{useEffect,useState} from 'react';

const describeError=value=>{
  if(value instanceof Error)return {message:value.message||value.name,stack:value.stack||''};
  return {message:String(value??'Okänt klientfel'),stack:''};
};

export class RuntimeErrorBoundary extends React.Component {
  state={error:null};
  static getDerivedStateFromError(error){return {error};}
  componentDidCatch(error,info){console.error('ByggKalk renderfel:',error,info);}
  render(){
    if(!this.state.error)return this.props.children;
    const details=describeError(this.state.error);
    return <main role="alert" style={{minHeight:'100vh',padding:24,background:'#160b0b',color:'#fff',fontFamily:'system-ui',overflowWrap:'anywhere'}}>
      <h1>ByggKalk fångade ett renderfel</h1>
      <p>Skicka den här felinformationen till supporten så att felet kan rättas.</p>
      <pre style={{whiteSpace:'pre-wrap',fontSize:13}}>{details.message}{details.stack?'\n\n'+details.stack:''}</pre>
      <button type="button" onClick={()=>window.location.reload()}>Ladda om ByggKalk</button>
    </main>;
  }
}

export default function RuntimeErrorMonitor({children}){
  const [error,setError]=useState(null);
  useEffect(()=>{
    const onError=event=>setError(describeError(event.error||event.message));
    const onRejection=event=>setError(describeError(event.reason));
    window.addEventListener('error',onError);
    window.addEventListener('unhandledrejection',onRejection);
    return()=>{
      window.removeEventListener('error',onError);
      window.removeEventListener('unhandledrejection',onRejection);
    };
  },[]);
  return <>
    {children}
    {error&&<aside role="alert" style={{position:'fixed',zIndex:2147483647,inset:'auto 8px 8px',maxHeight:'45vh',overflow:'auto',padding:16,border:'2px solid #ff6b6b',borderRadius:8,background:'#160b0b',color:'#fff',fontFamily:'system-ui',overflowWrap:'anywhere',boxShadow:'0 4px 24px #0008'}}>
      <strong>ByggKalk – klientfel</strong>
      <pre style={{whiteSpace:'pre-wrap',fontSize:12,margin:'8px 0 0'}}>{error.message}{error.stack?'\n\n'+error.stack:''}</pre>
    </aside>}
  </>;
}
