import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { accountQuery,servicesQuery } from '@/lib/queries';
import { head } from '@/lib/marketplace';
import { AccountLayout } from '@/components/marketplace/account-layout';
import { OrdersView } from '@/components/marketplace/orders-view';
import { PageError,PageNotFound } from '@/components/marketplace/route-state';
export const Route=createFileRoute('/_authenticated/orders')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(accountQuery),context.queryClient.ensureQueryData(servicesQuery)]);},head:()=>head('My orders','Manage your GSM orders, track fulfilment and view live rental expiry times.'),component:Orders,errorComponent:PageError,notFoundComponent:PageNotFound});
function Orders(){const {data:a}=useSuspenseQuery(accountQuery);const {data:s}=useSuspenseQuery(servicesQuery);return <AccountLayout admin={a.isAdmin}><div className="account-title"><div><h1>My orders</h1><p>Every order. Every update. In one place.</p></div></div><OrdersView orders={a.orders} services={s}/></AccountLayout>;}
