"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { NotificationRepositoryImpl } from "@/features/notifications/data/repositories/NotificationRepositoryImpl";
import {
  CreateNotificationChannelCommand,
  UpdateNotificationChannelCommand,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";
import {
  CreateNotificationChannelUseCaseImpl,
  DeleteNotificationChannelUseCaseImpl,
  ListNotificationChannelsUseCaseImpl,
  TestNotificationChannelUseCaseImpl,
  UpdateNotificationChannelUseCaseImpl,
} from "@/features/notifications/domain/usecases/impl/NotificationUseCasesImpl";
import { NotificationsAction } from "@/features/notifications/presentation/action/NotificationsAction";
import { NotificationsIntent } from "@/features/notifications/presentation/intent/NotificationsIntent";
import {
  initialNotificationsState,
  NotificationsState,
} from "@/features/notifications/presentation/state/NotificationsState";

export function useNotificationsViewModel() {
  const [state, setState] = useState<NotificationsState>(initialNotificationsState);
  const [pendingAction, setPendingAction] = useState<NotificationsAction | null>(null);

  const useCases = useMemo(() => {
    const env = getAppEnvConfig();
    const repo = new NotificationRepositoryImpl(env);
    return {
      listChannels: new ListNotificationChannelsUseCaseImpl(repo),
      createChannel: new CreateNotificationChannelUseCaseImpl(repo),
      updateChannel: new UpdateNotificationChannelUseCaseImpl(repo),
      deleteChannel: new DeleteNotificationChannelUseCaseImpl(repo),
      testChannel: new TestNotificationChannelUseCaseImpl(repo),
    };
  }, []);

  const loadChannels = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorBanner: null }));
    const res = await useCases.listChannels.execute();
    if (!res.ok) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        errorBanner: res.error.message,
      }));
      return;
    }
    setState((prev) => ({
      ...prev,
      isLoading: false,
      channels: res.value,
      errorBanner: null,
    }));
  }, [useCases]);

  const handleCreateChannel = useCallback(
    async (command: CreateNotificationChannelCommand) => {
      setState((prev) => ({ ...prev, isCreating: true }));
      const res = await useCases.createChannel.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isCreating: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      const secretReveal = res.value.signingSecret
        ? { channelName: res.value.name, secret: res.value.signingSecret }
        : null;

      await loadChannels();
      setState((prev) => ({
        ...prev,
        isCreating: false,
        newlyCreatedSecret: secretReveal ?? prev.newlyCreatedSecret,
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Registered "${res.value.name}" and synced gateway Redis cache.`,
      });
    },
    [useCases, loadChannels],
  );

  const handleUpdateChannel = useCallback(
    async (command: UpdateNotificationChannelCommand) => {
      setState((prev) => ({ ...prev, busyChannelId: command.channelId }));
      const res = await useCases.updateChannel.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, busyChannelId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      await loadChannels();
      setState((prev) => ({ ...prev, busyChannelId: null }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Updated "${res.value.name}" (${res.value.enabled ? "enabled" : "paused"}).`,
      });
    },
    [useCases, loadChannels],
  );

  const handleDeleteChannel = useCallback(
    async (channelId: string) => {
      setState((prev) => ({ ...prev, busyChannelId: channelId }));
      const res = await useCases.deleteChannel.execute(channelId);
      if (!res.ok) {
        setState((prev) => ({ ...prev, busyChannelId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      await loadChannels();
      setState((prev) => ({ ...prev, busyChannelId: null }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: "Notification channel removed and evicted from gateway cache.",
      });
    },
    [useCases, loadChannels],
  );

  const handleTestChannel = useCallback(
    async (channelId: string) => {
      setState((prev) => ({ ...prev, busyChannelId: channelId }));
      const res = await useCases.testChannel.execute(channelId);
      setState((prev) => ({ ...prev, busyChannelId: null }));
      if (!res.ok) {
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      setPendingAction({
        type: "SHOW_TOAST",
        level: res.value.delivered ? "info" : "error",
        message: `${res.value.channelName}: ${res.value.detail}`,
      });
    },
    [useCases],
  );

  const dispatch = useCallback(
    (intent: NotificationsIntent) => {
      switch (intent.type) {
        case "LOAD_CHANNELS":
          void loadChannels();
          break;
        case "CREATE_CHANNEL":
          void handleCreateChannel(intent.command);
          break;
        case "UPDATE_CHANNEL":
          void handleUpdateChannel(intent.command);
          break;
        case "DELETE_CHANNEL":
          void handleDeleteChannel(intent.channelId);
          break;
        case "TEST_CHANNEL":
          void handleTestChannel(intent.channelId);
          break;
        case "DISMISS_SECRET_BANNER":
          setState((prev) => ({ ...prev, newlyCreatedSecret: null }));
          break;
      }
    },
    [
      loadChannels,
      handleCreateChannel,
      handleUpdateChannel,
      handleDeleteChannel,
      handleTestChannel,
    ],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    dispatch({ type: "LOAD_CHANNELS" });
  }, [dispatch]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
