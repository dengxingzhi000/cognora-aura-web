"use client";

import { useEffect, useRef, useState, type TextareaHTMLAttributes } from "react";
import { Check, Loader2, RefreshCw, Sparkles, X } from "lucide-react";

import { useAgentWriting } from "@/features/platform-agent/hooks/use-platform-agent";
import { usePermission } from "@/hooks/use-permission";
import { PLATFORM_AGENT_PERMISSIONS } from "@/lib/api/contracts/platform-agent";
import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/components/ui/permission-gate";
import { Textarea } from "@/components/ui/textarea";

type AiWritingFieldProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "onChange" | "defaultValue" | "maxLength"
> & {
  value: string;
  onChange: (value: string) => void;
  context: Record<string, string>;
  scene: "PRODUCT_DESCRIPTION" | "SUPPLIER_REMARK" | "ORDER_NOTE" | "GENERAL_DESCRIPTION";
  maxLength?: number;
  language?: "zh-CN" | "en-US";
};

export function AiWritingField({
  value,
  onChange,
  context,
  scene,
  maxLength = 500,
  language = "zh-CN",
  disabled,
  ...textareaProps
}: AiWritingFieldProps) {
  const { hasPermission } = usePermission();
  const writing = useAgentWriting();
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ text: string; source: string } | null>(null);
  const generationRef = useRef(0);
  const canWrite = hasPermission(PLATFORM_AGENT_PERMISSIONS.writing);
  const source = JSON.stringify({ value, context, scene, maxLength, language });
  const currentSuggestion = suggestion?.source === source ? suggestion.text : null;

  useEffect(() => {
    generationRef.current += 1;
  }, [source]);

  const generate = async () => {
    const content = value.trim();
    const generation = ++generationRef.current;
    const requestSource = source;
    setError(null);
    setSuggestion(null);
    try {
      const result = await writing.mutateAsync({
        scene,
        action: content ? "POLISH" : "GENERATE",
        content,
        context,
        maxLength,
        language,
      });
      if (generation !== generationRef.current) return;
      if (!result.text.trim() || result.text.length > maxLength) {
        throw new Error("Invalid writing suggestion");
      }
      setSuggestion({ text: result.text, source: requestSource });
    } catch {
      if (generation !== generationRef.current) return;
      setError("AI 生成失败，请稍后重试");
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Textarea
          rows={4}
          maxLength={maxLength}
          disabled={disabled}
          className="pr-24"
          {...textareaProps}
          value={value}
          onChange={(event) => {
            generationRef.current += 1;
            setSuggestion(null);
            setError(null);
            onChange(event.target.value);
          }}
        />
        <div className="absolute top-2 right-2">
          <PermissionGate
            allowed={canWrite}
            reason={`需要 AI 写作助手权限（${PLATFORM_AGENT_PERMISSIONS.writing}）`}
          >
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canWrite || disabled || writing.isPending}
              onClick={() => void generate()}
            >
              {writing.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              {writing.isPending ? "生成中" : value.trim() ? "AI 润色" : "AI 生成"}
            </Button>
          </PermissionGate>
        </div>
      </div>

      <p className="text-muted-foreground text-xs">AI 内容仅供参考，请核对后再保存。</p>
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}

      {currentSuggestion && (
        <div
          role="region"
          aria-label="AI 生成建议"
          className="bg-muted/50 space-y-3 rounded-md border p-3"
        >
          <p className="text-sm whitespace-pre-wrap">{currentSuggestion}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onChange(currentSuggestion);
                setSuggestion(null);
                setError(null);
              }}
            >
              <Check className="size-3.5" />
              采用建议
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void generate()}>
              <RefreshCw className="size-3.5" />
              重新生成
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setSuggestion(null)}
            >
              <X className="size-3.5" />
              放弃
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
