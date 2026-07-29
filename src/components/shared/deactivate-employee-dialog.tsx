"use client";

import { useState } from "react";
import { Loader2, UserX, UserCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateEmployeeStatus } from "@/lib/employees";
import type { Employee } from "@/types";

interface DeactivateEmployeeDialogProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (employee: Employee) => void;
}

export function DeactivateEmployeeDialog({
  employee,
  open,
  onOpenChange,
  onUpdated,
}: DeactivateEmployeeDialogProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const isActive = employee?.status === "active";

  const handleConfirm = async () => {
    if (!employee) return;

    setIsUpdating(true);
    try {
      const updated = await updateEmployeeStatus(
        employee,
        isActive ? "inactive" : "active"
      );
      toast.success(
        `${employee.name} has been ${isActive ? "deactivated" : "reactivated"}`
      );
      onUpdated(updated);
      onOpenChange(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : `Failed to ${isActive ? "deactivate" : "reactivate"} employee`;
      toast.error(message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div
            className={`mb-2 flex size-10 items-center justify-center rounded-lg ${
              isActive
                ? "bg-amber-500/10 text-amber-600"
                : "bg-emerald-500/10 text-emerald-600"
            }`}
          >
            {isActive ? (
              <UserX className="size-5" />
            ) : (
              <UserCheck className="size-5" />
            )}
          </div>
          <DialogTitle>
            {isActive ? "Deactivate Employee" : "Reactivate Employee"}
          </DialogTitle>
          <DialogDescription>
            {isActive ? (
              <>
                Deactivating{" "}
                <span className="font-medium text-foreground">
                  {employee?.name}
                </span>{" "}
                will prevent them from signing in. Their record will remain in
                the system.
              </>
            ) : (
              <>
                Reactivating{" "}
                <span className="font-medium text-foreground">
                  {employee?.name}
                </span>{" "}
                will restore their access to the portal.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={isActive ? "destructive" : "default"}
            onClick={() => void handleConfirm()}
            disabled={isUpdating}
            data-testid={
              isActive ? "confirm-deactivate-employee" : "confirm-reactivate-employee"
            }
          >
            {isUpdating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {isActive ? "Deactivating..." : "Reactivating..."}
              </>
            ) : isActive ? (
              "Confirm Deactivate"
            ) : (
              "Confirm Reactivate"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
