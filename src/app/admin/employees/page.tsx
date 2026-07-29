"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCircle,
  UserPlus,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/page-header";
import { DeactivateEmployeeDialog } from "@/components/shared/deactivate-employee-dialog";
import { DeleteEmployeeDialog } from "@/components/shared/delete-employee-dialog";
import {
  EmployeeModal,
  type EmployeeModalState,
} from "@/components/shared/employee-modal";
import { TableEmptyRow } from "@/components/shared/table-empty-row";
import { ActiveBadge } from "@/components/shared/status-badge";
import { TablePagination } from "@/components/shared/table-pagination";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  buildEmployeeListFilters,
  loadEmployeesPageData,
  toApiEmployeeStatusFilter,
  type EmployeeListFilters,
  type EmployeeStatusFilter,
  type ManagerOption,
} from "@/lib/employees";
import { formatDate } from "@/lib/format";
import {
  DEFAULT_PAGE_SIZE,
  paginateItems,
} from "@/lib/table-utils";
import { getInitials } from "@/lib/user-utils";
import type { Employee } from "@/types";

export default function EmployeesPage() {
  const [list, setList] = useState<Employee[]>([]);
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modal, setModal] = useState<EmployeeModalState | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [statusTarget, setStatusTarget] = useState<Employee | null>(null);
  const [search, setSearch] = useState("");
  const [managerFilter, setManagerFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<EmployeeStatusFilter>("active");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const managersRef = useRef<ManagerOption[]>([]);

  const loadData = useCallback(async (filter: string, status: EmployeeStatusFilter) => {
    setIsLoading(true);
    try {
      const baseFilters = buildEmployeeListFilters(filter, managersRef.current) ?? {};
      const apiStatus = toApiEmployeeStatusFilter(status);
      const apiFilters: EmployeeListFilters = {
        ...baseFilters,
        ...(apiStatus ? { status: apiStatus } : {}),
      };
      const { employees, managers: managerList } = await loadEmployeesPageData(
        Object.keys(apiFilters).length > 0 ? apiFilters : undefined
      );

      managersRef.current = managerList;
      setManagers(managerList);

      const nextList =
        filter === "unassigned"
          ? employees.filter(
              (emp) => !emp.managerId || emp.manager === "Unassigned"
            )
          : employees;

      setList(nextList);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load employees";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshEmployees = useCallback(async () => {
    await loadData(managerFilter, statusFilter);
  }, [loadData, managerFilter, statusFilter]);

  useEffect(() => {
    void loadData(managerFilter, statusFilter);
  }, [loadData, managerFilter, statusFilter]);

  const handleManagerFilterChange = (value: string) => {
    setManagerFilter(value);
    setPage(1);
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return list;

    return list.filter((emp) =>
      [emp.name, emp.email, emp.employeeId, emp.designation, emp.manager]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [list, search]);

  const pagination = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  useEffect(() => {
    if (page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [page, pagination.totalPages]);

  const emptyMessage = useMemo(() => {
    if (search.trim() && managerFilter !== "all") {
      return "No employees match your search and manager filter";
    }
    if (search.trim()) {
      return "No employees match your search";
    }
    if (statusFilter === "inactive") {
      return "No inactive employees found";
    }
    if (managerFilter === "unassigned") {
      return "No employees without a manager";
    }
    if (managerFilter !== "all") {
      return "No employees found for this manager";
    }
    return "No employees found";
  }, [search, managerFilter, statusFilter]);

  const handleDeleted = (employeeId: string) => {
    setList((current) => current.filter((emp) => emp.id !== employeeId));
    if (
      modal &&
      modal.mode !== "add" &&
      modal.employee.id === employeeId
    ) {
      setModal(null);
    }
    void refreshEmployees();
  };

  const handleStatusUpdated = (updated: Employee) => {
    setList((current) =>
      current.map((emp) => (emp.id === updated.id ? updated : emp))
    );
    if (modal && modal.mode !== "add" && modal.employee.id === updated.id) {
      setModal({ mode: modal.mode, employee: updated });
    }
    void refreshEmployees();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        description="Manage employee records and leave policy assignments"
        actions={
          <Button onClick={() => setModal({ mode: "add" })} data-testid="add-employee">
            <Plus className="mr-2 size-4" />
            Add Employee
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b bg-muted/20 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="bg-background pl-8"
                disabled={isLoading}
                data-testid="employee-search"
              />
            </div>
            <SearchableSelect
              value={managerFilter}
              onValueChange={handleManagerFilterChange}
              disabled={isLoading}
              placeholder="Filter by manager"
              searchPlaceholder="Search managers..."
              triggerClassName="w-full bg-background sm:w-52"
              options={[
                { value: "all", label: "All managers" },
                { value: "unassigned", label: "Unassigned" },
                ...managers.map((manager) => ({
                  value: manager.id,
                  label: manager.name,
                })),
              ]}
            />
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as EmployeeStatusFilter);
                setPage(1);
              }}
              disabled={isLoading}
            >
              <SelectTrigger className="w-full bg-background sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {!isLoading && (
            <Badge variant="secondary" className="w-fit shrink-0">
              {filtered.length} {filtered.length === 1 ? "employee" : "employees"}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <div className="p-4">
            <TableSkeleton rows={6} />
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead>Employee</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Join Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.items.length === 0 ? (
                  <TableEmptyRow colSpan={7} message={emptyMessage} />
                ) : (
                  pagination.items.map((emp) => (
                    <TableRow
                      key={emp.id}
                      className="group transition-colors hover:bg-primary/5"
                      data-testid={`employee-row-${emp.id}`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                              {getInitials(emp.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{emp.name}</p>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              {emp.employeeId}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-muted-foreground">
                        {emp.email}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-orange-200 bg-orange-50 font-normal text-orange-700 hover:bg-orange-100"
                        >
                          {emp.designation}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {!emp.managerId || emp.manager === "Unassigned" ? (
                          <Button
                            variant="outline"
                            size="xs"
                            className="border-primary/30 bg-primary/5 text-primary shadow-none hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              setModal({ mode: "edit", employee: emp });
                            }}
                          >
                            <UserPlus className="size-3" />
                            Add manager
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
                            <UserCircle className="size-3.5 shrink-0 text-muted-foreground" />
                            {emp.manager}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(emp.joinDate)}
                      </TableCell>
                      <TableCell>
                        <ActiveBadge active={emp.status === "active"} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`View ${emp.name}`}
                            data-testid="view-employee"
                            onClick={(e) => {
                              e.stopPropagation();
                              setModal({ mode: "view", employee: emp });
                            }}
                          >
                            <Eye className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${emp.name}`}
                            data-testid="edit-employee"
                            onClick={(e) => {
                              e.stopPropagation();
                              setModal({ mode: "edit", employee: emp });
                            }}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={
                              emp.status === "active"
                                ? `Deactivate ${emp.name}`
                                : `Reactivate ${emp.name}`
                            }
                            data-testid={
                              emp.status === "active"
                                ? "deactivate-employee-row"
                                : "reactivate-employee-row"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              setStatusTarget(emp);
                            }}
                          >
                            <UserX className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:text-destructive"
                            aria-label={`Delete ${emp.name}`}
                            data-testid="delete-employee"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleting(emp);
                            }}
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
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
            />
          </>
        )}
      </div>

      <EmployeeModal
        state={modal}
        existingEmployees={list}
        onClose={() => setModal(null)}
        onSuccess={() => {
          void refreshEmployees();
        }}
        onEdit={(employee) => setModal({ mode: "edit", employee })}
        onView={(employee) => setModal({ mode: "view", employee })}
      />

      <DeleteEmployeeDialog
        employee={deleting}
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        onDeleted={handleDeleted}
      />

      <DeactivateEmployeeDialog
        employee={statusTarget}
        open={statusTarget !== null}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        onUpdated={handleStatusUpdated}
      />
    </div>
  );
}
