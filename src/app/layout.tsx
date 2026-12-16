import "./globals.css";
import {SessionProvider} from "@/lib/session-client";
import {Toaster} from "react-hot-toast";
export const metadata={title:"Medixo | Delivery",manifest:"/manifest.json"};
export const viewport={themeColor:"#0F9D8F",width:"device-width",initialScale:1,maximumScale:1};
export default function Root({children}:{children:React.ReactNode}){
  return <html lang="en"><body><SessionProvider>{children}<Toaster/></SessionProvider></body></html>;
}
