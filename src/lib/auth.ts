import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Hasło', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const { data: user, error } = await supabaseAdmin
          .from('users')
          .select('id, email, password_hash, global_role, company_id, branch_id, first_name, last_name, user_number')
          .eq('email', credentials.email)
          .maybeSingle();

        if (error || !user) return null;

        const valid = await bcrypt.compare(credentials.password, user.password_hash);
        if (!valid) return null;

        // PERF: Load roles at login time and embed into JWT.
        // This eliminates 2 extra Supabase round-trips on every requireAuth() call
        // since getAuthUser() will get session data from the token, not the DB.
        const [{ data: companyRoles }, { data: shopRoles }] = await Promise.all([
          supabaseAdmin
            .from('user_company_roles')
            .select('*, company:companies(*), branch:branches(*)')
            .eq('user_id', user.id),
          supabaseAdmin
            .from('user_shop_roles')
            .select('*, shop:shops(*)')
            .eq('user_id', user.id),
        ]);

        return {
          id: user.id,
          email: user.email,
          globalRole: user.global_role,
          companyId: user.company_id,
          branchId: user.branch_id,
          firstName: user.first_name,
          lastName: user.last_name,
          companyRoles: companyRoles ?? [],
          shopRoles: shopRoles ?? [],
          userNumber: user.user_number ?? '',
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 dni
  },
  callbacks: {
    async jwt({ token, user, trigger, session: updateData }) {
      if (user) {
        // Embed all essential user data into the JWT on login
        token.id = user.id;
        token.email = user.email;
        token.globalRole = user.globalRole;
        token.companyId = (user as any).companyId;
        token.branchId = (user as any).branchId;
        token.firstName = (user as any).firstName;
        token.lastName = (user as any).lastName;
        token.companyRoles = (user as any).companyRoles ?? [];
        token.shopRoles = (user as any).shopRoles ?? [];
        token.userNumber = (user as any).userNumber ?? '';
      }

      // Refresh roles from DB when client calls update() e.g. after creating a company
      if (trigger === 'update' && token.id) {
        try {
          const userId = token.id as string;
          const [userRes, companyRolesRes, shopRolesRes] = await Promise.all([
            supabaseAdmin.from('users').select('company_id, branch_id').eq('id', userId).single(),
            supabaseAdmin.from('user_company_roles').select('*, company:companies(*), branch:branches(*)').eq('user_id', userId),
            supabaseAdmin.from('user_shop_roles').select('*, shop:shops(*)').eq('user_id', userId),
          ]);
          if (userRes.data) {
            token.companyId  = userRes.data.company_id;
            token.branchId   = userRes.data.branch_id;
          }
          token.companyRoles = companyRolesRes.data ?? token.companyRoles;
          token.shopRoles    = shopRolesRes.data    ?? token.shopRoles;
        } catch (e) {
          console.error('[jwt] Failed to refresh roles:', e);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as Record<string, unknown>;
        u.id = token.id as string;
        u.globalRole = token.globalRole as string;
        u.companyId = token.companyId as string | null;
        u.branchId = token.branchId as string | null;
        u.firstName = token.firstName as string;
        u.lastName = token.lastName as string;
        u.companyRoles = token.companyRoles as unknown[];
        u.shopRoles = token.shopRoles as unknown[];
        u.userNumber = token.userNumber as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
