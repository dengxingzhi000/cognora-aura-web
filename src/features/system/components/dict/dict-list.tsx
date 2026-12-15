"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { z } from "zod";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  TableEmpty,
  TableLoading,
  TablePanel,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import {
  useCreateDictItem,
  useCreateDictType,
  useDeleteDictItem,
  useDeleteDictType,
  useDictItems,
  useDictTypeList,
  useUpdateDictItem,
  useUpdateDictType,
} from "../../hooks";
import type { DictItem, DictType } from "../../types";

const typeSchema = z.object({
  name: z.string().min(1, "字典名称必填"),
  code: z
    .string()
    .min(1, "字典编码必填")
    .regex(/^[a-z0-9_]+$/, "仅支持小写字母、数字和下划线"),
  description: z.string().optional(),
  status: z.enum(["active", "disabled"]),
});

const itemSchema = z.object({
  label: z.string().min(1, "标签必填"),
  value: z.string().min(1, "值必填"),
  sort: z.string().optional(),
  status: z.enum(["active", "disabled"]),
});

type TypeFormValues = z.infer<typeof typeSchema>;
type ItemFormValues = z.infer<typeof itemSchema>;

const blankType: TypeFormValues = {
  name: "",
  code: "",
  description: "",
  status: "active",
};

const blankItem: ItemFormValues = {
  label: "",
  value: "",
  sort: "0",
  status: "active",
};

type DeleteTarget =
  | { kind: "type"; value: DictType }
  | { kind: "item"; value: DictItem };

export default function DictList() {
  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<DictType | null>(null);
  const [itemsDict, setItemsDict] = useState<DictType | null>(null);
  const [editingItem, setEditingItem] = useState<DictItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const { data: dictTypes, isLoading } = useDictTypeList();
  const createDictType = useCreateDictType();
  const updateDictType = useUpdateDictType();
  const deleteDictType = useDeleteDictType();
  const { data: items, isLoading: itemsLoading } = useDictItems(itemsDict?.code ?? "");
  const createDictItem = useCreateDictItem();
  const updateDictItem = useUpdateDictItem();
  const deleteDictItem = useDeleteDictItem();

  const rows = dictTypes ?? [];

  const typeForm = useForm<TypeFormValues>({
    resolver: zodResolver(typeSchema),
    defaultValues: blankType,
    mode: "onBlur",
  });

  const itemForm = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: blankItem,
    mode: "onBlur",
  });

  useEffect(() => {
    if (!itemsDict) return;
    setEditingItem(null);
    itemForm.reset(blankItem);
  }, [itemsDict, itemForm]);

  const openCreateType = () => {
    setEditingType(null);
    typeForm.reset(blankType);
    setTypeDialogOpen(true);
  };

  const openEditType = (dict: DictType) => {
    setEditingType(dict);
    typeForm.reset({
      name: dict.name,
      code: dict.code,
      description: dict.description ?? "",
      status: dict.status,
    });
    setTypeDialogOpen(true);
  };

  const submitType = typeForm.handleSubmit(async (values) => {
    const payload: Partial<DictType> = {
      name: values.name.trim(),
      code: values.code.trim(),
      description: values.description?.trim() || undefined,
      status: values.status,
    };
    try {
      if (editingType) {
        await updateDictType.mutateAsync({ id: editingType.id, data: payload });
      } else {
        await createDictType.mutateAsync(payload);
      }
      setTypeDialogOpen(false);
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "保存失败";
      toast.error(message);
    }
  });

  const openEditItem = (item: DictItem) => {
    setEditingItem(item);
    itemForm.reset({
      label: item.label,
      value: item.value,
      sort: String(item.sort ?? 0),
      status: item.status,
    });
  };

  const submitItem = itemForm.handleSubmit(async (values) => {
    if (!itemsDict) return;
    const payload: Partial<DictItem> = {
      label: values.label.trim(),
      value: values.value.trim(),
      sort: Number.isNaN(Number(values.sort)) ? 0 : Number(values.sort),
      status: values.status,
    };
    try {
      if (editingItem) {
        await updateDictItem.mutateAsync({
          data: { ...payload, id: editingItem.id },
          dictTypeId: itemsDict.id,
          dictCode: itemsDict.code,
        });
      } else {
        await createDictItem.mutateAsync({
          data: payload,
          dictTypeId: itemsDict.id,
          dictCode: itemsDict.code,
        });
      }
      setEditingItem(null);
      itemForm.reset(blankItem);
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "保存失败";
      toast.error(message);
    }
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === "type") {
        await deleteDictType.mutateAsync(deleteTarget.value.id);
      } else {
        await deleteDictItem.mutateAsync(deleteTarget.value.id);
      }
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "删除失败";
      toast.error(message);
    } finally {
      setDeleteTarget(null);
    }
  };

  const typePending = createDictType.isPending || updateDictType.isPending;
  const itemPending = createDictItem.isPending || updateDictItem.isPending;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="系统管理"
        title="字典管理"
        description="维护系统枚举字典与字典项，供各业务模块统一取值"
        actions={
          <Button onClick={openCreateType}>
            <Plus />
            新建字典
          </Button>
        }
      />

      <TablePanel>
        <TableToolbar>
          <span className="text-muted-foreground text-xs">
            字典编码全局唯一，删除前请确认无业务引用
          </span>
          <TableToolbarEnd>
            <span className="text-muted-foreground text-xs">
              共 {rows.length} 个字典
            </span>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>暂无字典</TableEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">字典</TableHead>
                <TableHead>描述</TableHead>
                <TableHead numeric>字典项</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((dict) => (
                <TableRow key={dict.id}>
                  <TableCell>
                    <div
                      className="border-l-4 pl-2"
                      style={{
                        borderLeftColor:
                          dict.status === "active"
                            ? "var(--color-success)"
                            : "var(--color-error)",
                      }}
                    >
                      <div className="font-semibold">{dict.name}</div>
                      <div className="text-muted-foreground mt-0.5 font-mono text-xs">
                        {dict.code}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[320px] truncate">
                    {dict.description || "-"}
                  </TableCell>
                  <TableCell numeric>{dict.itemCount ?? 0}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={dict.status === "active" ? "success" : "destructive"}>
                      {dict.status === "active" ? "启用" : "禁用"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="维护字典项"
                        onClick={() => setItemsDict(dict)}
                      >
                        <Plus />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="编辑字典"
                        onClick={() => openEditType(dict)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="删除字典"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget({ kind: "type", value: dict })}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="text-muted-foreground border-t border-[var(--color-border-secondary)] px-3 py-2 text-xs">
          共 {rows.length} 个字典
        </div>
      </TablePanel>

      <Dialog open={typeDialogOpen} onOpenChange={setTypeDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingType ? "编辑字典" : "新建字典"}</DialogTitle>
            <DialogDescription>
              字典编码创建后不可修改，字典项在「维护字典项」中管理。
            </DialogDescription>
          </DialogHeader>
          <Form {...typeForm}>
            <form onSubmit={submitType} className="space-y-4">
              <FormField
                control={typeForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>字典名称</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={typeForm.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>字典编码</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="例如 order_status"
                        disabled={Boolean(editingType)}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={typeForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>描述</FormLabel>
                    <FormControl>
                      <Textarea rows={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={typeForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>状态</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="选择状态" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">启用</SelectItem>
                        <SelectItem value="disabled">禁用</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTypeDialogOpen(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={typePending}>
                  {typePending ? "保存中…" : "保存"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(itemsDict)}
        onOpenChange={(open) => !open && setItemsDict(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {itemsDict
                ? "字典项管理 — " + itemsDict.name + " (" + itemsDict.code + ")"
                : "字典项管理"}
            </DialogTitle>
            <DialogDescription>
              字典项的顺序决定下拉框展示顺序；删除前请确认无业务数据引用。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {itemsLoading ? (
              <TableLoading />
            ) : (items ?? []).length === 0 ? (
              <TableEmpty>暂无字典项</TableEmpty>
            ) : (
              <div className="overflow-hidden rounded-sm border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>标签</TableHead>
                      <TableHead>值</TableHead>
                      <TableHead numeric>排序</TableHead>
                      <TableHead className="text-center">状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(items ?? []).map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.label}</TableCell>
                        <TableCell>
                          <span className="font-mono text-xs">{item.value}</span>
                        </TableCell>
                        <TableCell numeric>{item.sort}</TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={item.status === "active" ? "success" : "destructive"}
                          >
                            {item.status === "active" ? "启用" : "禁用"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="编辑字典项"
                              onClick={() => openEditItem(item)}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="删除字典项"
                              className="text-destructive hover:text-destructive"
                              onClick={() =>
                                setDeleteTarget({ kind: "item", value: item })
                              }
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <Form {...itemForm}>
              <form
                onSubmit={submitItem}
                className="grid gap-3 border-t pt-4 sm:grid-cols-[1fr_1fr_90px_110px_auto] sm:items-end"
              >
                <FormField
                  control={itemForm.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>标签</FormLabel>
                      <FormControl>
                        <Input placeholder="显示名称" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>值</FormLabel>
                      <FormControl>
                        <Input placeholder="实际值" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="sort"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>排序</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} max={9999} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>状态</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="状态" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">启用</SelectItem>
                          <SelectItem value="disabled">禁用</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex items-center gap-2">
                  <Button type="submit" disabled={itemPending}>
                    {itemPending ? "保存中…" : editingItem ? "保存修改" : "新增字典项"}
                  </Button>
                  {editingItem && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingItem(null);
                        itemForm.reset(blankItem);
                      }}
                    >
                      取消编辑
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteTarget?.kind === "item" ? "确定删除该字典项？" : "确定删除该字典？"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              此操作不可撤销，请确认该字典没有被业务配置引用。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-[var(--color-error-hover)] text-white"
              onClick={confirmDelete}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
