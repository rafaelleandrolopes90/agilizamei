-- Segurança: o usuário não pode criar nem alterar a própria assinatura (antes podia mudar o plano
-- para "Premium" sem pagar). A assinatura gratuita é criada pelo gatilho handle_new_user (SECURITY
-- DEFINER) e as mudanças de plano passam a ser feitas só por administradores ou pelo servidor.
DROP POLICY IF EXISTS "users insert own subscription" ON public.subscriptions;
--> statement-breakpoint
DROP POLICY IF EXISTS "users update own subscription" ON public.subscriptions;
--> statement-breakpoint
DROP POLICY IF EXISTS "admins update subscriptions" ON public.subscriptions;
--> statement-breakpoint
CREATE POLICY "admins update subscriptions" ON public.subscriptions
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
--> statement-breakpoint
DROP POLICY IF EXISTS "admins insert subscriptions" ON public.subscriptions;
--> statement-breakpoint
CREATE POLICY "admins insert subscriptions" ON public.subscriptions
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
