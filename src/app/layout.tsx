import "./globals.css";
import {SessionProvider} from "@/lib/session-client";
import {Toaster} from "react-hot-toast";
import {InstallProvider} from "@/components/rider/InstallApp";
// staff only: keep it out of Google
export const metadata={title:"Medixo | Delivery",robots:{index:false,follow:false},manifest:"/manifest.json",applicationName:"Medixo Delivery",appleWebApp:{capable:true,title:"Medixo Delivery",statusBarStyle:"default" as const},icons:{icon:"/icons/icon-192.png",apple:"/icons/icon-192.png"}};
export const viewport={themeColor:"#0F9D8F",width:"device-width",initialScale:1,maximumScale:1};
export default function Root({children}:{children:React.ReactNode}){
  return <html lang="en"><body><SessionProvider><InstallProvider>{children}<Toaster/></InstallProvider></SessionProvider></body></html>;
}
