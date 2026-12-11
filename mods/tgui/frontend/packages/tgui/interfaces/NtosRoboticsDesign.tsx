import { NtosDesignConsole } from './NtosDesignConsole';

// Keep windows from older DM builds available during TGUI hot reload.
export const NtosRoboticsDesign = () => (
  <NtosDesignConsole fallbackTitle="Robotics Design Console" />
);
