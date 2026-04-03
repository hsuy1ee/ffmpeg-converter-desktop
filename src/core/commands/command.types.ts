export interface CommandPlan {
  executable: string;
  args: string[];
  preview: string;
  strategy: "transcode" | "remux";
  fallbackPlan?: Omit<CommandPlan, "fallbackPlan">;
}
