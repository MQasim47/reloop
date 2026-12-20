"use client";

import { CheckCheck } from "lucide-react";
import { useMe, useRepo } from "@/lib/data/queries";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { NotificationList } from "@/components/shell/notifications";

export default function NotificationsPage() {
  const me = useMe();
  const repo = useRepo();
  const { t } = useT();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={t("notifications.title")}
        actions={
          <Button variant="outline" size="sm" onClick={() => repo.notifications.markAllRead(me.id)}>
            <CheckCheck /> {t("notifications.markAll")}
          </Button>
        }
      />
      <Card>
        <CardBody className="py-2">
          <NotificationList userId={me.id} />
        </CardBody>
      </Card>
    </div>
  );
}
