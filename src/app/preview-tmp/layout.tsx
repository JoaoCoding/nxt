import { AdminSidebar } from "@/components/admin/sidebar";
export default function L({children}:{children:React.ReactNode}){return (<div className="flex min-h-screen bg-bone"><AdminSidebar fullName="Joao" email="x" role="owner" /><main className="min-w-0 flex-1 overflow-x-hidden px-4 pb-10 pt-20 md:p-10">{children}</main></div>);}
