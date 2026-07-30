"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/page-header";
import { DeleteEmployeeDialog } from "@/components/shared/delete-employee-dialog";
import {
  EmployeeModal,
  type EmployeeModalState,
} from "@/components/shared/employee-modal";
import { ManagerModal } from "@/components/shared/manager-modal";
import { ActiveBadge } from "@/components/shared/status-badge";
import { TablePagination } from "@/components/shared/table-pagination";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { TableEmptyRow } from "@/components/shared/table-empty-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getEmployees } from "@/lib/employees";
import { getAllManagers, type ManagerStatusFilter } from "@/lib/managers";
import { DEFAULT_PAGE_SIZE, paginateItems } from "@/lib/table-utils";
import type { Employee, Manager, ManagerTeamMember } from "@/types";

export default function ManagersPage() {
  const [managers, setManagers] = useState<Manager[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ManagerStatusFilter>("active");
  const [page, setPage] = useState(1);
  const [viewingManager, setViewingManager] = useState<Manager | null>(null);
  const [employeeModal, setEmployeeModal] = useState<EmployeeModalState | null>(null);
  const [deletingManager, setDeletingManager] = useState<{
    employee: Employee;
    teamSize: number;
  } | null>(null);

  const loadData = useCallback(async (status: ManagerStatusFilter) => {
    setIsLoading(true);
    try {
      const [managerList, employeeList] = await Promise.all([
        getAllManagers(status),
        getEmployees(),
      ]);
      setManagers(managerList);
      setEmployees(employeeList);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load managers";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(statusFilter);
  }, [loadData, statusFilter]);

  const pagination = useMemo(
    () => paginateItems(managers, page, DEFAULT_PAGE_SIZE),
    [managers, page]
  );

  useEffect(() => {
    if (page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [page, pagination.totalPages]);

  const emptyMessage =
    statusFilter === "all" ? "No managers found" : `No ${statusFilter} managers found`;

  const findEmployeeForManager = (manager: Manager): Employee | undefined =>
    employees.find(
      (employee) => employee.id === manager.id || employee.employeeId === manager.employeeId
    );

  const handleEditManager = (manager: Manager) => {
    const employee = findEmployeeForManager(manager);
    if (!employee) {
      toast.error("Employee record not found for this manager");
      return;
    }
    setEmployeeModal({ mode: "edit", employee });
  };

  const handleDeleteManager = (manager: Manager) => {
    const employee = findEmployeeForManager(manager);
    if (!employee) {
      toast.error("Employee record not found for this manager");
      return;
    }
    setDeletingManager({ employee, teamSize: manager.teamSize });
  };

  const handleViewTeamMember = (member: ManagerTeamMember) => {
    const employee = employees.find((item) => item.id === member.id);
    if (!employee) {
      toast.error("Employee record not found for this team member");
      return;
    }
    setEmployeeModal({ mode: "view", employee });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Managers"
        description="View managers and their team members. Edit and delete actions use employee records."
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b bg-muted/20 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value as ManagerStatusFilter);
              setPage(1);
            }}
            disabled={isLoading}
          >
            <SelectTrigger className="w-full bg-background sm:w-40" data-testid="manager-status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          {!isLoading && (
            <Badge variant="secondary" className="w-fit shrink-0">
              {managers.length}{" "}
              {managers.length === 1 ? "manager" : "managers"}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <div className="p-4">
            <TableSkeleton rows={5} />
          </div>
        ) : (
          <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Manager Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Team Size</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.items.length === 0 ? (
                <TableEmptyRow colSpan={8} message={emptyMessage} />
              ) : (
                pagination.items.map((mgr) => (
                  <TableRow key={mgr.id} className="group">
                    <TableCell className="font-mono text-xs">{mgr.employeeId}</TableCell>
                    <TableCell className="font-medium">{mgr.name}</TableCell>
                    <TableCell>{mgr.email}</TableCell>
                    <TableCell>{mgr.contactNo || "—"}</TableCell>
                    <TableCell>{mgr.designation}</TableCell>
                    <TableCell>
                      <ActiveBadge active={mgr.status === "active"} />
                    </TableCell>
                    <TableCell>{mgr.teamSize}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`View ${mgr.name}`}
                          data-testid="view-manager"
                          onClick={() => setViewingManager(mgr)}
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${mgr.name}`}
                          data-testid="edit-manager"
                          onClick={() => handleEditManager(mgr)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive"
                          aria-label={`Delete ${mgr.name}`}
                          data-testid="delete-manager"
                          onClick={() => handleDeleteManager(mgr)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalItems={pagination.totalItems}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
          </>
        )}
      </div>

      <ManagerModal
        manager={viewingManager}
        onClose={() => setViewingManager(null)}
        onViewTeamMember={handleViewTeamMember}
      />

      <EmployeeModal
        state={employeeModal}
        onClose={() => setEmployeeModal(null)}
        onSuccess={() => {
          void loadData(statusFilter);
        }}
        onEdit={(employee) => setEmployeeModal({ mode: "edit", employee })}
        onView={(employee) => setEmployeeModal({ mode: "view", employee })}
      />

      <DeleteEmployeeDialog
        employee={deletingManager?.employee ?? null}
        variant="manager"
        teamSize={deletingManager?.teamSize ?? 0}
        open={deletingManager !== null}
        onOpenChange={(open) => !open && setDeletingManager(null)}
        onDeleted={() => {
          setDeletingManager(null);
          void loadData(statusFilter);
        }}
      />
    </div>
  );
}
