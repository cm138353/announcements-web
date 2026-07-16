"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DiscordConnect } from "@/components/discord-connect";
import { DiscordServerChannelConfig } from "@/components/discord-server-channel-config";
import { getDiscordConfigurationAction } from "@/lib/actions/discord";

function DiscordSettingsContent() {
  const searchParams = useSearchParams();
  const justConnected = searchParams.get("connected") === "true";

  const [checking, setChecking] = useState(!justConnected);
  const [isConnected, setIsConnected] = useState(justConnected);

  useEffect(() => {
    if (justConnected) return;

    async function checkConnection() {
      try {
        const result = await getDiscordConfigurationAction();
        if (result.success && result.isConnected) {
          setIsConnected(true);
        }
      } catch {
        // Not connected
      } finally {
        setChecking(false);
      }
    }

    checkConnection();
  }, [justConnected]);

  if (checking) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-2xl font-bold text-gray-900">
          Discord Settings
        </h1>
        <p className="mb-6 text-sm text-gray-600">
          Connect your Discord account and configure which server and channel to
          publish announcements to.
        </p>
        <div className="text-sm text-gray-500">Checking connection...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold text-gray-900">
        Discord Settings
      </h1>
      <p className="mb-6 text-sm text-gray-600">
        Connect your Discord account and configure which server and channel to
        publish announcements to.
      </p>

      {isConnected ? (
        <div className="flex flex-col gap-6">
          {justConnected && (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              Discord connected successfully!
            </div>
          )}

          <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-4 py-3">
            <svg className="h-5 w-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm font-medium text-green-700">Discord account connected</span>
          </div>

          <DiscordServerChannelConfig />

          <div className="border-t border-gray-200 pt-4">
            <p className="mb-2 text-sm text-gray-600">
              Need to reconnect or use a different account?
            </p>
            <DiscordConnect />
          </div>
        </div>
      ) : (
        <DiscordConnect />
      )}
    </div>
  );
}

export default function DiscordSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            Discord Settings
          </h1>
          <p className="mb-6 text-sm text-gray-600">
            Connect your Discord account and configure which server and channel
            to publish announcements to.
          </p>
          <div className="text-sm text-gray-500">Loading...</div>
        </div>
      }
    >
      <DiscordSettingsContent />
    </Suspense>
  );
}
