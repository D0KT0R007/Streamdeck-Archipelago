export type SessionType={
    "host":string
    "port":number
}

const activeSession:SessionType ={
            "host":"",
            "port":0  
            }

export function setActiveSession(host:string,port:number){
    activeSession.host=host
    activeSession.port=port
    onSessionChange()
}

export function getActiveSession():SessionType{
    return {...activeSession}
}

function onSessionChange(){

}