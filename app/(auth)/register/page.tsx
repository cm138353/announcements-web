"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction } from "@/lib/actions/auth";
import type { AuthFormState } from "@/lib/types/announcement";

const initialState: AuthFormState = {};

export default function RegisterPage() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    initialState
  );

  return (
    <div className="w-full max-w-md mx-auto">
      <h1 className="text-2xl font-bold text-center mb-6">Create Account</h1>

      {state.message && (
        <div
          className="mb-4 p-3 rounded bg-red-100 border border-red-300 text-red-700 text-sm"
          role="alert"
        >
          {state.message}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div>
          <label
            htmlFor="userName"
            className="block text-sm font-medium mb-1"
          >
            Username
          </label>
          <input
            id="userName"
            name="userName"
            type="text"
            defaultValue={state._formData?.userName ?? ""}
            aria-describedby={
              state.errors?.userName ? "userName-error" : undefined
            }
            aria-invalid={!!state.errors?.userName}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {state.errors?.userName && (
            <p id="userName-error" className="mt-1 text-sm text-red-600">
              {state.errors.userName[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="emailAddress"
            className="block text-sm font-medium mb-1"
          >
            Email Address
          </label>
          <input
            id="emailAddress"
            name="emailAddress"
            type="email"
            defaultValue={state._formData?.emailAddress ?? ""}
            aria-describedby={
              state.errors?.emailAddress ? "emailAddress-error" : undefined
            }
            aria-invalid={!!state.errors?.emailAddress}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {state.errors?.emailAddress && (
            <p id="emailAddress-error" className="mt-1 text-sm text-red-600">
              {state.errors.emailAddress[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium mb-1"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            defaultValue={state._formData?.password ?? ""}
            aria-describedby={
              state.errors?.password ? "password-error" : undefined
            }
            aria-invalid={!!state.errors?.password}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {state.errors?.password && (
            <p id="password-error" className="mt-1 text-sm text-red-600">
              {state.errors.password[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="appName"
            className="block text-sm font-medium mb-1"
          >
            App Name
          </label>
          <input
            id="appName"
            name="appName"
            type="text"
            defaultValue={state._formData?.appName ?? ""}
            aria-describedby={
              state.errors?.appName ? "appName-error" : undefined
            }
            aria-invalid={!!state.errors?.appName}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {state.errors?.appName && (
            <p id="appName-error" className="mt-1 text-sm text-red-600">
              {state.errors.appName[0]}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-2 px-4 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? "Creating account..." : "Register"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
