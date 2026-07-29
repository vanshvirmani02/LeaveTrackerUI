"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Check, Eye, FileText, X } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { FormField } from "@/components/shared/form-field";
import {
  DateRangePicker,
  type DateRangeValue,
} from "@/components/shared/date-range-picker";
import { StatusBadge } from "@/components/shared/status-badge";
import { TableEmptyRow } from "@/components/shared/table-empty-row";
import { TablePagination } from "@/components/shared/table-pagination";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useFormErrors } from "@/hooks/use-form-errors";
import {
  buildFieldErrors,
  hasFieldErrors,
  validateDateRange,
  validateRequired,
} from "@/lib/form-validation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatHalfDayPeriod } from "@/lib/format";
import { formatLeaveDayCount } from "@/lib/leave-days";
import {
  getAdminLeaveRequests,
  updateLeaveRequestAction,
  type LeaveRequestAction,
} from "@/lib/leave-requests";
import { DEFAULT_PAGE_SIZE, paginateItems } from "@/lib/table-utils";
import { toast } from "sonner";
import type { LeaveRequest } from "@/types";

function formatBalance(value: number | undefined) {
  if (value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return formatLeaveDayCount(value);
}

function formatOptionalText(value?: string | null) {
  return value?.trim() || "—";
}

function getContextColumnLabels(statusFilter: string): [string, string] {
  if (statusFilter === "approved") {
    return ["Approval Reason", "Approved By"];
  }

  if (statusFilter === "rejected") {
    return ["Rejection Reason", "Rejected By"];
  }

  if (statusFilter === "pending") {
    return ["Reason", "Available Leaves"];
  }

  return ["Reason / Details", "Available / By"];
}

function getContextColumnValues(req: LeaveRequest): [string, string] {
  if (req.status === "approved") {
    return [
      formatOptionalText(req.approvalReason || req.reason),
      formatOptionalText(req.approvedBy),
    ];
  }

  if (req.status === "rejected") {
    return [
      formatOptionalText(req.rejectionReason || req.reason),
      formatOptionalText(req.approvedBy),
    ];
  }

  return [formatOptionalText(req.reason), formatBalance(req.currentLeaveBalance)];
}

export default function LeaveRequestsPage() {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [rejectDialogRequest, setRejectDialogRequest] =
    useState<LeaveRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const { errors, setFormErrors, clearFieldError, clearAllErrors } =
    useFormErrors<"rejectionReason">();
  const [employeeNameFilter, setEmployeeNameFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [dateRange, setDateRange] = useState<DateRangeValue | undefined>();
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const loadLeaveRequests = useCallback(async () => {
    const rangeError = validateDateRange(
      dateRange?.startDate ?? "",
      dateRange?.endDate ?? ""
    );
    setDateRangeError(rangeError);
    if (rangeError) {
      return [];
    }

    const requests = await getAdminLeaveRequests({
      employeeName: employeeNameFilter || undefined,
      status:
        statusFilter === "all"
          ? undefined
          : (statusFilter as "pending" | "approved" | "rejected"),
      sortOrder,
      startDate: dateRange?.startDate || undefined,
      endDate: dateRange?.endDate || undefined,
    });

    setLeaveRequests(requests);
    return requests;
  }, [employeeNameFilter, statusFilter, sortOrder, dateRange]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      if (!cancelled) {
        setIsLoading(true);
      }
      try {
        await loadLeaveRequests();
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error ? error.message : "Failed to fetch leave requests";
          toast.error(message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [loadLeaveRequests]);

  const filtered = useMemo(() => leaveRequests, [leaveRequests]);

  const pagination = useMemo(
    () => paginateItems(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page]
  );

  const [contextColumnOneLabel, contextColumnTwoLabel] = useMemo(
    () => getContextColumnLabels(statusFilter),
    [statusFilter]
  );

  useEffect(() => {
    if (page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [page, pagination.totalPages]);

  const handleAction = async (
    req: LeaveRequest,
    action: LeaveRequestAction,
    rejectionReasonValue?: string
  ) => {
    if (!req.employeeId || !req.leaveTypeId) {
      toast.error("Missing employee or leave type details for this request");
      return;
    }

    if (action === "REJECT" && !rejectionReasonValue?.trim()) {
      toast.error("Rejection reason is required");
      return;
    }

    setActioningId(req.id);
    try {
      await updateLeaveRequestAction(req.id, {
        action,
        employeeId: req.employeeId,
        leaveType: req.leaveTypeId,
        rejectionReason: rejectionReasonValue,
      });

      await loadLeaveRequests();
      setSelectedRequest(null);
      setRejectDialogRequest(null);
      setRejectionReason("");

      toast.success(
        `Leave request for ${req.employeeName} ${action === "APPROVE" ? "approved" : "rejected"}`
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update leave request";
      toast.error(message);
    } finally {
      setActioningId(null);
    }
  };

  const openRequestDetails = (req: LeaveRequest) => {
    setSelectedRequest(req);
  };

  const closeRequestDetails = () => {
    setSelectedRequest(null);
  };

  const openRejectDialog = (req: LeaveRequest) => {
    setRejectDialogRequest(req);
    setRejectionReason("");
    clearAllErrors();
  };

  const handleConfirmReject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!rejectDialogRequest) {
      return;
    }

    const nextErrors = buildFieldErrors<"rejectionReason">([
      {
        field: "rejectionReason",
        error: validateRequired(rejectionReason, "Please provide a rejection reason"),
      },
    ]);

    setFormErrors(nextErrors);

    if (hasFieldErrors(nextErrors)) {
      return;
    }

    await handleAction(rejectDialogRequest, "REJECT", rejectionReason);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Requests"
        description="Review and manage all leave requests"
      />

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search employee name"
          value={employeeNameFilter}
          onChange={(e) => {
            setEmployeeNameFilter(e.target.value);
            setPage(1);
          }}
          className="w-52"
        />
        <Select value={statusFilter} onValueChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <DateRangePicker
          value={dateRange}
          restrictEndToToday
          onChange={(value) => {
            setDateRange(value);
            setPage(1);
            const rangeError = validateDateRange(
              value?.startDate ?? "",
              value?.endDate ?? ""
            );
            setDateRangeError(rangeError);
          }}
        />
        {dateRangeError ? (
          <p className="w-full text-sm text-destructive" role="alert">
            {dateRangeError}
          </p>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        {isLoading ? (
          <div className="p-4">
            <TableSkeleton rows={6} />
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead>Employee</TableHead>
                  <TableHead>Leave Type</TableHead>
                  <TableHead>Requested Days</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 font-medium"
                      onClick={() =>
                        setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                      }
                    >
                      Start Date
                      <ArrowUpDown className="size-3.5 text-muted-foreground" />
                    </button>
                  </TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>{contextColumnOneLabel}</TableHead>
                  <TableHead>{contextColumnTwoLabel}</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.items.length === 0 ? (
                  <TableEmptyRow colSpan={9} message="No leave requests found" />
                ) : (
                  pagination.items.map((req) => {
                    const [contextPrimary, contextSecondary] =
                      getContextColumnValues(req);

                    return (
                    <TableRow key={req.id} className="hover:bg-muted/20">
                      <TableCell className="font-medium">
                        <div className="space-y-0.5">
                          <p>{req.employeeName}</p>
                          {req.employeeId &&
                          req.employeeName !== req.employeeId ? (
                            <p className="font-mono text-xs text-muted-foreground">
                              {req.employeeId}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>{req.leaveType}</TableCell>
                      <TableCell>
                        {formatBalance(req.requestedLeaveDays ?? req.days)}
                      </TableCell>
                      <TableCell>{formatDate(req.startDate)}</TableCell>
                      <TableCell>{formatDate(req.endDate)}</TableCell>
                      <TableCell
                        className="max-w-[180px] truncate"
                        title={contextPrimary}
                      >
                        {contextPrimary}
                      </TableCell>
                      <TableCell
                        className="max-w-[140px] truncate"
                        title={contextSecondary}
                      >
                        {contextSecondary}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={req.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {req.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-emerald-600 hover:text-emerald-700"
                                aria-label={`Approve ${req.employeeName}`}
                                data-testid="approve-leave-request"
                                onClick={() => openRequestDetails(req)}
                              >
                                <Check className="size-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-red-600 hover:text-red-700"
                                aria-label={`Reject ${req.employeeName}`}
                                data-testid="reject-leave-request"
                                onClick={() => openRequestDetails(req)}
                              >
                                <X className="size-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openRequestDetails(req)}
                            data-testid="view-leave-request"
                          >
                            <Eye className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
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

      <Dialog
        open={selectedRequest !== null}
        onOpenChange={(open) => {
          if (!open) closeRequestDetails();
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Leave Request Details</DialogTitle>
            <DialogDescription>
              {selectedRequest?.employeeName} - {selectedRequest?.leaveType}
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Status
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={selectedRequest.status} />
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Start Date
                  </p>
                  <p className="mt-1 font-medium">{formatDate(selectedRequest.startDate)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    End Date
                  </p>
                  <p className="mt-1 font-medium">{formatDate(selectedRequest.endDate)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Employee
                  </p>
                  <p className="mt-1 font-medium">{selectedRequest.employeeName}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Employee ID
                  </p>
                  <p className="mt-1 font-medium">{selectedRequest.employeeId || "-"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Manager
                  </p>
                  <p className="mt-1 font-medium">{selectedRequest.manager}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Leave Type
                  </p>
                  <p className="mt-1 font-medium">{selectedRequest.leaveType}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Current Leave Balance
                  </p>
                  <p className="mt-1 font-medium">
                    {formatBalance(selectedRequest.currentLeaveBalance)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Requested Leave Days
                  </p>
                  <p className="mt-1 font-medium">
                    {formatBalance(
                      selectedRequest.requestedLeaveDays ?? selectedRequest.days
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Total Available Leaves
                  </p>
                  <p className="mt-1 font-medium">
                    {formatBalance(selectedRequest.totalAvailableLeaves)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Emergency Contact
                  </p>
                  <p className="mt-1 font-medium">
                    {selectedRequest.emergencyContactNo || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Location
                  </p>
                  <p className="mt-1 font-medium">{selectedRequest.location || "—"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Applied On
                  </p>
                  <p className="mt-1 font-medium">{formatDate(selectedRequest.appliedDate)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Half Day
                  </p>
                  <p className="mt-1 font-medium">
                    {selectedRequest.halfDay
                      ? formatHalfDayPeriod(selectedRequest.halfDayPeriod) ||
                        "Yes"
                      : "No"}
                  </p>
                </div>
                {selectedRequest.status === "approved" && (
                  <>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        Approved By
                      </p>
                      <p className="mt-1 font-medium">
                        {formatOptionalText(selectedRequest.approvedBy)}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        Approval Reason
                      </p>
                      <p className="mt-1 font-medium">
                        {formatOptionalText(
                          selectedRequest.approvalReason || selectedRequest.reason
                        )}
                      </p>
                    </div>
                  </>
                )}
                {selectedRequest.status === "rejected" && (
                  <>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        Rejected By
                      </p>
                      <p className="mt-1 font-medium">
                        {formatOptionalText(selectedRequest.approvedBy)}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        Rejection Reason
                      </p>
                      <p className="mt-1 font-medium">
                        {formatOptionalText(
                          selectedRequest.rejectionReason || selectedRequest.reason
                        )}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="rounded-lg border p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Reason</p>
                <p className="mt-2 text-sm leading-relaxed">
                  {selectedRequest.reason || "-"}
                </p>
              </div>

              {selectedRequest.attachmentDoc && (
                <div className="rounded-lg border p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Attachment
                  </p>
                  <a
                    href={selectedRequest.attachmentDoc}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                  >
                    <FileText className="size-4" />
                    View document
                  </a>
                </div>
              )}

              {selectedRequest.status === "pending" && (
                <div className="flex justify-end gap-2 border-t pt-3">
                  <Button
                    variant="outline"
                    className="text-red-600 hover:text-red-700"
                    disabled={actioningId === selectedRequest.id}
                    onClick={() => openRejectDialog(selectedRequest)}
                  >
                    Reject
                  </Button>
                  <Button
                    disabled={actioningId === selectedRequest.id}
                    onClick={() => void handleAction(selectedRequest, "APPROVE")}
                  >
                    Approve
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={rejectDialogRequest !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRejectDialogRequest(null);
            setRejectionReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>
              {rejectDialogRequest
                ? `Provide a reason for rejecting ${rejectDialogRequest.employeeName}'s leave request.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => void handleConfirmReject(event)} noValidate>
            <FormField
              label="Rejection Reason"
              htmlFor="rejectionReason"
              required
              error={errors.rejectionReason}
            >
              <Textarea
                id="rejectionReason"
                placeholder="Explain why this leave request is being rejected..."
                rows={4}
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  clearFieldError("rejectionReason");
                }}
                disabled={actioningId === rejectDialogRequest?.id}
              />
            </FormField>
            <DialogFooter showCloseButton>
              <Button
                type="submit"
                variant="destructive"
                disabled={actioningId === rejectDialogRequest?.id}
              >
                Reject Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
