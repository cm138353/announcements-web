"use client";

import { useState, useEffect } from "react";
import {
  getDiscordServersAction,
  getDiscordChannelsAction,
  saveDiscordConfigAction,
  getDiscordConfigurationAction,
} from "@/lib/actions/discord";

interface Server {
  id?: string;
  name?: string;
}

interface Channel {
  id?: string;
  name?: string;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function DiscordServerChannelConfig() {
  const [servers, setServers] = useState<Server[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedServer, setSelectedServer] = useState("");
  const [selectedChannel, setSelectedChannel] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasSavedConfig, setHasSavedConfig] = useState(false);
  const [editing, setEditing] = useState(false);
  const [serversLoaded, setServersLoaded] = useState(false);
  const [serversError, setServersError] = useState<string | null>(null);
  const [channelsError, setChannelsError] = useState<string | null>(null);
  const [noChannelsMessage, setNoChannelsMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    setInitialLoading(true);

    try {
      const configResult = await getDiscordConfigurationAction();
      if (configResult.success && configResult.guildId && configResult.channelId) {
        setSelectedServer(configResult.guildId);
        setSelectedChannel(configResult.channelId);
        setHasSavedConfig(true);
        // Don't load servers/channels — user can click Change to edit
      } else {
        // No saved config, go straight to editing mode
        setEditing(true);
        await loadServersAndChannels();
      }
    } catch {
      setEditing(true);
      await loadServersAndChannels();
    } finally {
      setInitialLoading(false);
    }
  }

  async function loadServersAndChannels(preSelectedGuild?: string) {
    setLoading(true);
    setServersError(null);

    await wait(5000);

    try {
      const result = await getDiscordServersAction();
      if (result.success) {
        setServers(result.servers);
        setServersLoaded(true);

        // If there's a pre-selected server, load its channels
        const guildToLoad = preSelectedGuild || selectedServer;
        if (guildToLoad && result.servers.some((s) => s.id === guildToLoad)) {
          await wait(5000);
          const channelsResult = await getDiscordChannelsAction(guildToLoad);
          if (channelsResult.success) {
            if (channelsResult.channels.length === 0) {
              setNoChannelsMessage("No channels available for this server");
            } else {
              setChannels(channelsResult.channels);
            }
          } else {
            setChannelsError(channelsResult.message);
          }
        }
      } else {
        setServersError(result.message);
      }
    } catch {
      setServersError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleChange() {
    setEditing(true);
    setLoading(true);
    await loadServersAndChannels(selectedServer);
  }

  async function handleServerChange(guildId: string) {
    setSelectedServer(guildId);
    setSelectedChannel("");
    setChannels([]);
    setChannelsError(null);
    setNoChannelsMessage(null);
    setSuccessMessage(null);
    setSaveError(null);

    if (!guildId) return;

    setLoading(true);
    await wait(5000);

    try {
      const result = await getDiscordChannelsAction(guildId);
      if (result.success) {
        if (result.channels.length === 0) {
          setNoChannelsMessage("No channels available for this server");
        } else {
          setChannels(result.channels);
        }
      } else {
        setChannelsError(result.message);
      }
    } catch {
      setChannelsError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!selectedServer || !selectedChannel) return;

    setLoading(true);
    setSuccessMessage(null);
    setSaveError(null);

    try {
      const result = await saveDiscordConfigAction(selectedServer, selectedChannel);
      if (result.success) {
        setSuccessMessage("Discord configuration saved successfully.");
        setHasSavedConfig(true);
        setEditing(false);
      } else {
        setSaveError(result.message);
      }
    } catch {
      setSaveError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const canSave = selectedServer !== "" && selectedChannel !== "" && serversLoaded;
  const noServers = serversLoaded && servers.length === 0;

  if (initialLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        Loading configuration...
      </div>
    );
  }

  // Saved config view — show summary + Change button
  if (hasSavedConfig && !editing) {
    const serverName = servers.find((s) => s.id === selectedServer)?.name;
    const channelName = channels.find((c) => c.id === selectedChannel)?.name;

    return (
      <div className="flex flex-col gap-3">
        {successMessage && (
          <p className="text-sm text-green-600" role="status">{successMessage}</p>
        )}
        <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-gray-700">
            <span className="font-medium">Server:</span>{" "}
            {serverName || "Configured"}
          </p>
          <p className="mt-1 text-sm text-gray-700">
            <span className="font-medium">Channel:</span>{" "}
            {channelName ? `#${channelName}` : "Configured"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleChange}
          disabled={loading}
          className="self-start inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading && (
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          )}
          {loading ? "Loading..." : "Change"}
        </button>
      </div>
    );
  }

  // Editing view — show dropdowns + save
  return (
    <div className="flex flex-col gap-4">
      {loading && !serversLoaded && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Loading servers...
        </div>
      )}

      {serversError && (
        <p className="text-sm text-red-600" role="alert">{serversError}</p>
      )}

      {noServers && (
        <p className="text-sm text-gray-600">No eligible Discord servers found</p>
      )}

      {!noServers && serversLoaded && (
        <div className="flex flex-col gap-1">
          <label htmlFor="server-select" className="text-sm font-medium text-gray-700">
            Server
          </label>
          <select
            id="server-select"
            value={selectedServer}
            onChange={(e) => handleServerChange(e.target.value)}
            disabled={loading}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">Select a server</option>
            {servers.map((server) => (
              <option key={server.id} value={server.id || ""}>
                {server.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {channelsError && (
        <p className="text-sm text-red-600" role="alert">{channelsError}</p>
      )}

      {noChannelsMessage && (
        <p className="text-sm text-gray-600">{noChannelsMessage}</p>
      )}

      {channels.length > 0 && (
        <div className="flex flex-col gap-1">
          <label htmlFor="channel-select" className="text-sm font-medium text-gray-700">
            Channel
          </label>
          <select
            id="channel-select"
            value={selectedChannel}
            onChange={(e) => {
              setSelectedChannel(e.target.value);
              setSuccessMessage(null);
              setSaveError(null);
            }}
            disabled={loading}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">Select a channel</option>
            {channels.map((channel) => (
              <option key={channel.id} value={channel.id || ""}>
                #{channel.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Only show Save when dropdowns are loaded and selections made */}
      {serversLoaded && (
        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave || loading}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Save Discord configuration"
        >
          {loading && (
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          )}
          {loading ? "Saving..." : "Save"}
        </button>
      )}

      {successMessage && (
        <p className="text-sm text-green-600" role="status">{successMessage}</p>
      )}

      {saveError && (
        <p className="text-sm text-red-600" role="alert">{saveError}</p>
      )}
    </div>
  );
}
