// src/app/api/auth/[...nextauth]/route.js
import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import prisma from "@/lib/prisma"

const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email:    { label: "Email",    type: "email"    },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // Find user in database
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        })

        if (!user) return null

        // Verify password
        const passwordMatch = await bcrypt.compare(
          credentials.password,
          user.password
        )

        if (!passwordMatch) return null

        // Return user object — this gets stored in the session
        return {
          id:    user.id,
          name:  user.name,
          email: user.email,
          role:  user.role,
        }
      },
    }),
  ],

  callbacks: {
    // Add role to the JWT token
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.id   = user.id
      }
      return token
    },

    // Add role to the session
    async session({ session, token }) {
      if (token) {
        session.user.role = token.role
        session.user.id   = token.id
      }
      return session
    },
  },

  pages: {
    signIn: "/login",  // use our custom login page
  },

  session: {
    strategy: "jwt",
  },

  secret: process.env.AUTH_SECRET,
})

export { handler as GET, handler as POST }