import { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import AppProvider from "@/providers/app-provider";
import LocaleAttributes from "@/components/providers/locale-attributes";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <LocaleAttributes locale={locale} />
      <AppProvider>{children}</AppProvider>
    </NextIntlClientProvider>
  );
}
