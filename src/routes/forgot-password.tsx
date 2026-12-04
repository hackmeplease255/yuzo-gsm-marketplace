import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/marketplace/auth-form';
import { head } from '@/lib/marketplace';
export const Route=createFileRoute('/forgot-password')({head:()=>head('Forgot password','Request a secure password recovery link for your YUZOFASTERUNLOCKER account.'),component:()=> <AuthForm mode="forgot"/>});
