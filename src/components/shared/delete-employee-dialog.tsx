"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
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
import {
  deleteEmployee,
  getEmployeePendingLeaveCount,
} from "@/lib/employees";
import type { Employee } from "@/types";

interface DeleteEmployeeDialogProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: (employeeId: string) => void;
  variant?: "employee" | "manager";
  teamSize?: number;
}

export function DeleteEmployeeDialog({
  employee,
  open,
  onOpenChange,
  onDeleted,
  variant = "employee",
  teamSize = 0,
}: DeleteEmployeeDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const [isLoadingPending, setIsLoadingPending] = useState(false);

  useEffect(() => {
    if (!open || !employee || variant === "manager") {
      setPendingLeaveCount(0);
      setIsLoadingPending(false);
      return;
    }

    let cancelled = false;
    setIsLoadingPending(true);

    void getEmployeePendingLeaveCount(employee.name)
      .then((count) => {
        if (!cancelled) {
          setPendingLeaveCount(count);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPendingLeaveCount(0);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingPending(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, employee, variant]);

  const isManagerDelete = variant === "manager";

  const handleDelete = async () => {
    if (!employee) return;

    setIsDeleting(true);
    try {
      await deleteEmployee(employee.id);
      toast.success(
        isManagerDelete
          ? `${employee.name} has been deleted as a manager`
          : `${employee.name} has been deleted`
      );
      onDeleted(employee.id);
      onOpenChange(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete employee";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="delete-employee-dialog">
        <DialogHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <Trash2 className="size-5" />
          </div>
          <DialogTitle>
            {isManagerDelete ? "Delete Manager" : "Delete Employee"}
          </DialogTitle>
          <DialogDescription>
            {isManagerDelete ? (
              <>
                This will permanently delete{" "}
                <span className="font-medium text-foreground">{employee?.name}</span>{" "}
                as a manager and remove their employee record. This action cannot be
                undone.
              </>
            ) : (
              <>
                This will permanently delete{" "}
                <span className="font-medium text-foreground">{employee?.name}</span>.
                This action cannot be undone.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {isManagerDelete && (
          <div
            className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100"
            data-testid="delete-manager-unlink-warning"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              {teamSize > 0 ? (
                <>
                  This manager currently has {teamSize} team member
                  {teamSize === 1 ? "" : "s"}. Those employees will be unlinked from
                  this manager and will need to be reassigned.
                </>
              ) : (
                "This manager has no team members assigned."
              )}
            </p>
          </div>
        )}

        {!isManagerDelete && isLoadingPending ? (
          <p className="text-sm text-muted-foreground">Checking pending leave requests...</p>
        ) : !isManagerDelete && pendingLeaveCount > 0 ? (
          <div
            className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100"
            data-testid="delete-pending-leave-warning"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              This employee has {pendingLeaveCount} pending leave request
              {pendingLeaveCount === 1 ? "" : "s"}. Deleting may fail or leave
              orphaned records depending on backend policy.
            </p>
          </div>
        ) : null}

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
            data-testid="cancel-delete-employee"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleDelete()}
            disabled={isDeleting}
            data-testid="confirm-delete-employee"
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Deleting...
              </>
            ) : isManagerDelete ? (
              "Yes, Delete Manager"
            ) : (
              "Yes, Delete Employee"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
