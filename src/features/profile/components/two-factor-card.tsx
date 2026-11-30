"use client";

import { useState } from "react";
import { message } from "antd";
import { Copy, RefreshCw, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TwoFactorSetupResponse } from "@/lib/api/contracts/auth";
import {
  use2faDisable,
  use2faEnable,
  use2faRegenerateRecoveryCodes,
  use2faSetup,
  useProfile,
} from "../hooks";

const copyText = (value: string) => {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    message.error("当前浏览器不支持剪贴板写入");
    return;
  }
  void navigator.clipboard
    .writeText(value)
    .then(() => message.success("已复制"))
    .catch(() => message.error("复制失败"));
};

export function TwoFactorCard() {
  const { data: profile } = useProfile();
  const setup = use2faSetup();
  const enable = use2faEnable();
  const disable = use2faDisable();
  const regenerate = use2faRegenerateRecoveryCodes();

  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [enableCode, setEnableCode] = useState("");
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableCode, setDisableCode] = useState("");
  const [regenOpen, setRegenOpen] = useState(false);
  const [regenCode, setRegenCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  const startSetup = async () => {
    setEnableCode("");
    const data = await setup.mutateAsync().catch(() => null);
    if (data) setSetupData(data);
  };

  const submitEnable = async () => {
    if (!enableCode.trim()) return;
    await enable.mutateAsync(enableCode.trim()).catch(() => undefined);
    setSetupData(null);
    setEnableCode("");
  };

  const submitDisable = async () => {
    if (!disableCode.trim()) return;
    await disable.mutateAsync(disableCode.trim()).catch(() => undefined);
    setDisableOpen(false);
    setDisableCode("");
  };

  const submitRegenerate = async () => {
    if (!regenCode.trim()) return;
    const result = await regenerate
      .mutateAsync(regenCode.trim())
      .catch(() => null);
    if (result) {
      setRegenOpen(false);
      setRegenCode("");
      setRecoveryCodes(result.codes);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-4" />
                二次验证（TOTP）
              </CardTitle>
              <CardDescription>
                使用认证器 App（Google Authenticator、1Password 等）生成动态验证码。
                恢复码只展示一次，请离线保存。
              </CardDescription>
            </div>
            {profile?.twoFactorEnabled !== undefined && (
              <Badge variant={profile.twoFactorEnabled ? "secondary" : "outline"}>
                {profile.twoFactorEnabled ? "已启用" : "未启用"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Button disabled={setup.isPending} onClick={startSetup}>
            {setup.isPending ? "初始化中…" : "启用二次验证"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setDisableCode("");
              setDisableOpen(true);
            }}
          >
            关闭二次验证
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setRegenCode("");
              setRegenOpen(true);
            }}
          >
            <RefreshCw className="size-3.5" />
            重生成恢复码
          </Button>
          <p className="text-muted-foreground w-full text-xs">
            关闭与重生成恢复码需要输入当前 TOTP；关闭也接受 10 位一次性恢复码。
          </p>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(setupData)}
        onOpenChange={(open) => !open && setSetupData(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>启用二次验证</DialogTitle>
            <DialogDescription>
              在认证器 App 中手动输入下面的密钥，或导入 otpauth URI；随后输入 App
              生成的 6 位验证码完成绑定。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label className="text-xs">密钥</Label>
              <div className="mt-1 flex items-center gap-2">
                <Input
                  value={setupData?.secret ?? ""}
                  readOnly
                  className="font-mono text-xs"
                />
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="复制密钥"
                  onClick={() => copyText(setupData?.secret ?? "")}
                >
                  <Copy />
                </Button>
              </div>
            </div>
            <div>
              <Label className="text-xs">otpauth URI</Label>
              <div className="mt-1 flex items-start gap-2">
                <pre className="bg-muted max-h-24 flex-1 overflow-auto rounded-lg p-2 text-[10px] break-all whitespace-pre-wrap">
                  {setupData?.otpauthUri}
                </pre>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="复制 otpauth URI"
                  onClick={() => copyText(setupData?.otpauthUri ?? "")}
                >
                  <Copy />
                </Button>
              </div>
            </div>
            <div>
              <Label className="text-xs">6 位验证码</Label>
              <Input
                value={enableCode}
                onChange={(event) => setEnableCode(event.target.value)}
                placeholder="例如 123456"
                maxLength={6}
                className="mt-1 font-mono"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSetupData(null)}>
              取消
            </Button>
            <Button
              disabled={enableCode.trim().length < 6 || enable.isPending}
              onClick={submitEnable}
            >
              {enable.isPending ? "校验中…" : "确认启用"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={disableOpen} onOpenChange={setDisableOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>关闭二次验证</DialogTitle>
            <DialogDescription>
              输入当前 TOTP 或一个 10 位恢复码。关闭后登录将不再要求二次验证。
            </DialogDescription>
          </DialogHeader>
          <Input
            value={disableCode}
            onChange={(event) => setDisableCode(event.target.value)}
            placeholder="TOTP 或恢复码"
            maxLength={32}
            className="font-mono"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisableOpen(false)}>
              取消
            </Button>
            <Button
              variant="destructive"
              disabled={!disableCode.trim() || disable.isPending}
              onClick={submitDisable}
            >
              {disable.isPending ? "校验中…" : "确认关闭"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>重生成恢复码</DialogTitle>
            <DialogDescription>
              旧恢复码将立即失效。先输入当前 TOTP 验证身份。
            </DialogDescription>
          </DialogHeader>
          <Input
            value={regenCode}
            onChange={(event) => setRegenCode(event.target.value)}
            placeholder="6 位 TOTP"
            maxLength={6}
            className="font-mono"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRegenOpen(false)}>
              取消
            </Button>
            <Button
              disabled={regenCode.trim().length < 6 || regenerate.isPending}
              onClick={submitRegenerate}
            >
              {regenerate.isPending ? "生成中…" : "生成恢复码"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(recoveryCodes)}
        onOpenChange={(open) => !open && setRecoveryCodes(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>恢复码</DialogTitle>
            <DialogDescription>
              这些恢复码只展示这一次。请离线保存；每个恢复码只能使用一次。
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 rounded-lg border p-3 font-mono text-xs">
            {(recoveryCodes ?? []).map((code) => (
              <span key={code}>{code}</span>
            ))}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => copyText((recoveryCodes ?? []).join("\n"))}
            >
              <Copy className="size-3.5" />
              复制全部
            </Button>
            <Button onClick={() => setRecoveryCodes(null)}>我已保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
