import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface User {
    id: string;
    globalRole?: string;
  }

  interface Session {
    user: DefaultSession['user'] & {
      id: string;
      globalRole?: string;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    globalRole?: string;
  }
}
