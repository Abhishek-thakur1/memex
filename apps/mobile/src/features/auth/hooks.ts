import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Username } from '@memex/shared';
import { checkName, requestCode, setupProfile, verifyCode } from './api';
import { saveUser, startSession } from './session';

export const useRequestCode = () => useMutation({ mutationFn: requestCode });

export const useVerifyCode = () =>
  useMutation({
    mutationFn: verifyCode,
    onSuccess: startSession,
  });

export const useSetupProfile = () =>
  useMutation({
    mutationFn: setupProfile,
    onSuccess: saveUser,
  });

/** Checks a name once typing pauses. `waiting` covers the pause as well as the request. */
export function useNameCheck(name: string) {
  const [settled, setSettled] = useState(name);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(name), 350);
    return () => clearTimeout(timer);
  }, [name]);

  const valid = Username.safeParse(name).success;
  const query = useQuery({
    queryKey: ['name-check', settled],
    queryFn: () => checkName(settled),
    enabled: valid && settled === name,
  });
  const current = valid && settled === name;
  return {
    valid,
    waiting: valid && (settled !== name || query.isFetching),
    failed: current && query.isError && !query.isFetching,
    answer: current && !query.isFetching ? query.data : undefined,
    retry: () => void query.refetch(),
  };
}

/** Counts whole seconds down to 0. `restart` sets it going again. */
export function useCountdown(seconds: number) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(now);
      if (now === 0) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  const restart = (from: number) => {
    setLeft(from);
    setEndsAt(Date.now() + from * 1000);
  };
  return { left, restart };
}
