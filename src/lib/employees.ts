import API from "@/lib/api";
import type { ApiRole } from "@/lib/auth";
import { encrypt } from "@/lib/encrypt";
import {
  mapApiCertifications,
  mapApiSkills,
  mapCertificationsToApi,
  mapSkillsToApi,
  type ApiEmployeeCertification,
  type ApiEmployeeSkill,
} from "@/lib/employee-skills";
import type {
  Employee,
  EmployeeBankDetails,
  EmployeeCertification,
  EmployeeSalary,
  EmployeeSkill,
  EmploymentType,
  PayrollType,
  ProfileApprovalStatus,
} from "@/types";

export interface ApiManagerRef {
  id: string;
  name: string;
}

type ApiEmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERN"
  | "PERMANENT";
type ApiPayrollType = "MONTHLY" | "WEEKLY";
type ApiProfileApprovalStatus = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";

interface ApiEmployeeSalary {
  ctc?: number;
  basicSalary?: number;
  hra?: number;
  specialAllowance?: number;
  pf?: number;
  providentFund?: number;
  professionalTax?: number;
  salaryEffectiveDate?: string;
  effectiveFrom?: string;
  payrollType?: ApiPayrollType;
}

interface ApiEmployeeBank {
  accountHolderName?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  branch?: string;
  upiId?: string | null;
  bankStatus?: ApiProfileApprovalStatus;
  status?: ApiProfileApprovalStatus;
  approvalStatus?: ApiProfileApprovalStatus;
}

interface ApiEmployeeSkillsRecord {
  employeeId?: string;
  skills?: (string | ApiEmployeeSkill)[];
  primarySkill?: string | null;
  certifications?: string | string[] | ApiEmployeeCertification[] | null;
  skillsStatus?: ApiProfileApprovalStatus;
  status?: ApiProfileApprovalStatus;
  approvalStatus?: ApiProfileApprovalStatus;
  resumeUrl?: string | null;
}

export interface ApiEmployee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  contactNo?: string;
  joiningDate: string;
  designation?: string | null;
  department?: string | null;
  role: ApiRole;
  manager?: ApiManagerRef | null;
  managerId?: string | null;
  status: "ACTIVE" | "INACTIVE";
  createdAt?: string;
  updatedAt?: string;
  leavePolicy?: string | null;
  leavePolicyId?: string | null;
  yearsOfExperience?: number;
  employmentType?: ApiEmploymentType;
  workLocation?: string | null;
  salary?: ApiEmployeeSalary;
  bank?: ApiEmployeeBank | null;
  bankDetails?: ApiEmployeeBank | null;
  bankStatus?: ApiProfileApprovalStatus;
  skills?: (string | ApiEmployeeSkill)[] | ApiEmployeeSkillsRecord | null;
  skillsStatus?: ApiProfileApprovalStatus;
  primarySkill?: string | null;
  certifications?: string | string[] | ApiEmployeeCertification[] | null;
}

export interface GetEmployeesResponse {
  success: boolean;
  count?: number;
  employees: ApiEmployee[];
  message?: string;
}

export interface EmployeeMutationResponse {
  success: boolean;
  employee: ApiEmployee;
  message?: string;
}

export interface DeleteEmployeeResponse {
  success: boolean;
  message?: string;
}

export interface CreateEmployeeInput {
  name: string;
  email: string;
  password: string;
  contactNo: string;
  joiningDate: string;
  designation?: string;
  department?: string;
  managerId?: string;
  yearsOfExperience?: number;
  employmentType?: EmploymentType;
  workLocation?: string;
  salary?: EmployeeSalary;
  bank?: EmployeeBankDetails;
  skills?: EmployeeSkill[];
  primarySkill?: string;
  certifications?: EmployeeCertification[];
}

export type EmployeeStatus = "active" | "inactive";

export interface UpdateEmployeeInput {
  name?: string;
  email?: string;
  password?: string;
  contactNo?: string;
  joiningDate?: string;
  designation?: string;
  department?: string;
  managerId?: string | null;
  yearsOfExperience?: number;
  employmentType?: EmploymentType;
  workLocation?: string;
  salary?: EmployeeSalary;
  bank?: EmployeeBankDetails;
  skills?: EmployeeSkill[];
  primarySkill?: string;
  certifications?: EmployeeCertification[];
  status?: EmployeeStatus;
}

export interface ManagerOption {
  id: string;
  name: string;
}

export interface ApiManagerListItem {
  id: string;
  _id?: string;
  name: string;
  designation?: string | null;
  email?: string;
  teamCount?: number;
}

export interface GetManagersListResponse {
  success: boolean;
  count?: number;
  managers?: ApiManagerListItem[];
  employees?: ApiManagerListItem[];
  message?: string;
}

export type EmployeeSortType = "name" | "email" | "joiningDate";
export type EmployeeSortOrder = "asc" | "desc";

export interface EmployeeListFilters {
  managerId?: string;
  managerName?: string;
  status?: "ACTIVE" | "INACTIVE";
  search?: string;
  sort_type?: EmployeeSortType;
  sort_order?: EmployeeSortOrder;
  startDate?: string;
  endDate?: string;
}

export interface EmailAvailabilityResponse {
  success: boolean;
  available?: boolean;
  isAvailable?: boolean;
  exists?: boolean;
  message?: string;
}

export type EmployeeStatusFilter = "all" | "active" | "inactive";

export function toApiEmployeeStatusFilter(
  status: EmployeeStatusFilter
): EmployeeListFilters["status"] | undefined {
  if (status === "active") {
    return "ACTIVE";
  }

  if (status === "inactive") {
    return "INACTIVE";
  }

  return undefined;
}

const employmentTypeFromApi: Record<ApiEmploymentType, EmploymentType> = {
  FULL_TIME: "permanent",
  PART_TIME: "permanent",
  PERMANENT: "permanent",
  CONTRACT: "contract",
  INTERN: "intern",
};

const employmentTypeToApi: Record<EmploymentType, ApiEmploymentType> = {
  permanent: "FULL_TIME",
  contract: "CONTRACT",
  intern: "INTERN",
};

const payrollTypeFromApi: Record<ApiPayrollType, PayrollType> = {
  MONTHLY: "monthly",
  WEEKLY: "weekly",
};

const payrollTypeToApi: Record<PayrollType, ApiPayrollType> = {
  monthly: "MONTHLY",
  weekly: "WEEKLY",
};

const approvalStatusFromApi: Record<ApiProfileApprovalStatus, ProfileApprovalStatus> = {
  NOT_SUBMITTED: "not_submitted",
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

function mapApprovalStatus(
  status?: ApiProfileApprovalStatus
): ProfileApprovalStatus {
  return status ? approvalStatusFromApi[status] : "not_submitted";
}

function toSalaryEffectiveDate(value?: string): string | undefined {
  if (!value?.trim()) return undefined;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString();
}

function mapApiSalary(salary?: ApiEmployeeSalary): EmployeeSalary | undefined {
  if (!salary) return undefined;

  const effectiveFrom = salary.salaryEffectiveDate ?? salary.effectiveFrom;

  return {
    ctc: salary.ctc,
    basicSalary: salary.basicSalary,
    hra: salary.hra,
    specialAllowance: salary.specialAllowance,
    providentFund: salary.pf ?? salary.providentFund,
    professionalTax: salary.professionalTax,
    effectiveFrom,
    payrollType: salary.payrollType
      ? payrollTypeFromApi[salary.payrollType]
      : undefined,
  };
}

function mapApiBank(bank?: ApiEmployeeBank | null): EmployeeBankDetails | undefined {
  if (!bank) return undefined;

  return {
    accountHolderName: bank.accountHolderName,
    bankName: bank.bankName,
    accountNumber: bank.accountNumber,
    ifscCode: bank.ifscCode,
    branch: bank.branch,
    upiId: bank.upiId ?? undefined,
  };
}

function extractEmployeeBank(api: ApiEmployee): ApiEmployeeBank | undefined {
  return api.bank ?? api.bankDetails ?? undefined;
}

function extractEmployeeBankStatus(
  api: ApiEmployee
): ApiProfileApprovalStatus | undefined {
  const bank = extractEmployeeBank(api);

  return (
    api.bankStatus ??
    bank?.bankStatus ??
    bank?.status ??
    bank?.approvalStatus
  );
}

function hasBankData(bank?: EmployeeBankDetails): boolean {
  return Boolean(
    bank?.accountHolderName?.trim() ||
      bank?.bankName?.trim() ||
      bank?.accountNumber?.trim()
  );
}

function inferBankStatus(
  bank?: EmployeeBankDetails,
  status?: ApiProfileApprovalStatus
): ProfileApprovalStatus {
  if (status) return mapApprovalStatus(status);
  return hasBankData(bank) ? "pending" : "not_submitted";
}

function extractEmployeeSkillsRecord(
  api: ApiEmployee
): ApiEmployeeSkillsRecord | undefined {
  if (api.skills && !Array.isArray(api.skills)) {
    return api.skills;
  }

  if (
    Array.isArray(api.skills) ||
    api.primarySkill ||
    api.certifications
  ) {
    return {
      skills: Array.isArray(api.skills) ? api.skills : undefined,
      primarySkill: api.primarySkill,
      certifications: api.certifications,
      skillsStatus: api.skillsStatus,
    };
  }

  return undefined;
}

function extractEmployeeSkills(
  api: ApiEmployee
): (string | ApiEmployeeSkill)[] | undefined {
  const record = extractEmployeeSkillsRecord(api);
  return record?.skills ?? (Array.isArray(api.skills) ? api.skills : undefined);
}

function extractEmployeePrimarySkill(api: ApiEmployee): string | undefined {
  const record = extractEmployeeSkillsRecord(api);

  return (
    record?.primarySkill?.trim() ||
    api.primarySkill?.trim() ||
    undefined
  );
}

function extractEmployeeCertifications(
  api: ApiEmployee
): string | string[] | ApiEmployeeCertification[] | null | undefined {
  const record = extractEmployeeSkillsRecord(api);

  return record?.certifications ?? api.certifications;
}

function extractEmployeeSkillsStatus(
  api: ApiEmployee
): ApiProfileApprovalStatus | undefined {
  const record = extractEmployeeSkillsRecord(api);

  return (
    api.skillsStatus ??
    record?.skillsStatus ??
    record?.status ??
    record?.approvalStatus
  );
}

function hasSkillsData(options: {
  skills?: EmployeeSkill[];
  primarySkill?: string;
  certifications?: EmployeeCertification[];
}): boolean {
  return Boolean(
    options.skills?.length ||
      options.primarySkill?.trim() ||
      options.certifications?.length
  );
}

function inferSkillsStatus(
  options: {
    skills?: EmployeeSkill[];
    primarySkill?: string;
    certifications?: EmployeeCertification[];
  },
  status?: ApiProfileApprovalStatus
): ProfileApprovalStatus {
  if (status) return mapApprovalStatus(status);
  return hasSkillsData(options) ? "pending" : "not_submitted";
}

function mapApiSkillsFromEmployee(
  skills?: (string | ApiEmployeeSkill)[]
): EmployeeSkill[] | undefined {
  return mapApiSkills(skills);
}

function hasSalaryData(salary: EmployeeSalary): boolean {
  return (
    salary.ctc !== undefined ||
    salary.basicSalary !== undefined ||
    salary.hra !== undefined ||
    salary.specialAllowance !== undefined ||
    salary.providentFund !== undefined ||
    salary.professionalTax !== undefined ||
    Boolean(salary.effectiveFrom?.trim()) ||
    salary.payrollType !== undefined
  );
}

function mapSalaryToApi(salary?: EmployeeSalary) {
  if (!salary || !hasSalaryData(salary)) return undefined;

  return {
    ctc: salary.ctc,
    basicSalary: salary.basicSalary,
    hra: salary.hra,
    specialAllowance: salary.specialAllowance,
    pf: salary.providentFund,
    professionalTax: salary.professionalTax,
    salaryEffectiveDate: toSalaryEffectiveDate(salary.effectiveFrom),
    payrollType: salary.payrollType
      ? payrollTypeToApi[salary.payrollType]
      : undefined,
  };
}

function mapBankToApi(bank?: EmployeeBankDetails) {
  if (!bank) return undefined;

  return {
    accountHolderName: bank.accountHolderName?.trim() || undefined,
    bankName: bank.bankName?.trim() || undefined,
    accountNumber: bank.accountNumber?.trim() || undefined,
    ifscCode: bank.ifscCode?.trim() || undefined,
    branch: bank.branch?.trim() || undefined,
    upiId: bank.upiId?.trim() || undefined,
  };
}

function buildEmployeePayload(
  input: CreateEmployeeInput | UpdateEmployeeInput,
  options?: { includePassword?: boolean }
) {
  const payload: Record<string, unknown> = {};

  if ("name" in input && input.name !== undefined) {
    payload.name = input.name.trim();
  }
  if ("email" in input && input.email !== undefined) {
    payload.email = input.email.trim().toLowerCase();
  }
  if (
    options?.includePassword &&
    "password" in input &&
    input.password?.trim()
  ) {
    payload.password = encrypt(input.password.trim());
  } else if ("password" in input && input.password?.trim()) {
    payload.password = encrypt(input.password.trim());
  }
  if ("contactNo" in input && input.contactNo !== undefined) {
    payload.contactNo = input.contactNo.trim();
  }
  if ("joiningDate" in input && input.joiningDate !== undefined) {
    payload.joiningDate = input.joiningDate;
  }
  if ("designation" in input && input.designation !== undefined) {
    payload.designation = input.designation.trim();
  }
  if ("department" in input && input.department !== undefined) {
    payload.department = input.department.trim() || undefined;
  }
  if ("managerId" in input && input.managerId !== undefined) {
    payload.managerId = input.managerId;
  }
  if ("yearsOfExperience" in input && input.yearsOfExperience !== undefined) {
    payload.yearsOfExperience = input.yearsOfExperience;
  }
  if ("employmentType" in input && input.employmentType !== undefined) {
    payload.employmentType = employmentTypeToApi[input.employmentType];
  }
  if ("workLocation" in input && input.workLocation !== undefined) {
    payload.workLocation = input.workLocation.trim() || undefined;
  }
  if ("salary" in input && input.salary !== undefined) {
    payload.salary = mapSalaryToApi(input.salary);
  }
  if ("bank" in input && input.bank !== undefined) {
    payload.bank = mapBankToApi(input.bank);
  }
  if ("skills" in input && input.skills !== undefined) {
    payload.skills = mapSkillsToApi(input.skills);
  }
  if ("primarySkill" in input && input.primarySkill !== undefined) {
    payload.primarySkill = input.primarySkill.trim() || undefined;
  }
  if ("certifications" in input && input.certifications !== undefined) {
    payload.certifications = mapCertificationsToApi(input.certifications);
  }
  if ("status" in input && input.status !== undefined) {
    payload.status = input.status === "inactive" ? "INACTIVE" : "ACTIVE";
  }

  return payload;
}

function mapManagerOptions(data: GetManagersListResponse): ManagerOption[] {
  const items = data.managers ?? data.employees ?? [];

  return items
    .map((item) => ({
      id: item.id ?? item._id ?? "",
      name: item.name?.trim() ?? "",
    }))
    .filter((item) => item.id && item.name);
}

export function buildEmployeeListFilters(
  managerFilter: string,
  managers: ManagerOption[]
): EmployeeListFilters | undefined {
  if (managerFilter === "all" || managerFilter === "unassigned") {
    return undefined;
  }

  const manager = managers.find((item) => item.id === managerFilter);
  if (manager) {
    return { managerName: manager.name };
  }

  return { managerId: managerFilter };
}

async function fetchEmployeesFromApi(
  filters?: EmployeeListFilters
): Promise<Employee[]> {
  const params: Record<string, string> = {};

  if (filters?.managerName) {
    params.managerName = filters.managerName;
  } else if (filters?.managerId) {
    params.managerId = filters.managerId;
  }

  if (filters?.status) {
    params.status = filters.status;
  }

  if (filters?.search?.trim()) {
    params.search = filters.search.trim();
  }

  if (filters?.sort_type) {
    params.sort_type = filters.sort_type;
  }

  if (filters?.sort_order) {
    params.sort_order = filters.sort_order;
  }

  if (filters?.startDate) {
    params.startDate = filters.startDate;
  }

  if (filters?.endDate) {
    params.endDate = filters.endDate;
  }

  const { data } = await API.get<GetEmployeesResponse>("/admin/employees", {
    params: Object.keys(params).length > 0 ? params : undefined,
  });

  if (!data.success) {
    throw new Error(data.message ?? "Failed to fetch employees");
  }

  return data.employees.map(mapApiEmployeeToEmployee);
}

export function mapApiEmployeeToEmployee(api: ApiEmployee): Employee {
  const managerId = api.manager?.id ?? api.managerId ?? "";
  const managerName = api.manager
    ? api.manager.name || "—"
    : managerId
      ? "—"
      : "Unassigned";
  const bank = mapApiBank(extractEmployeeBank(api));
  const skills = mapApiSkillsFromEmployee(extractEmployeeSkills(api));
  const primarySkill = extractEmployeePrimarySkill(api);
  const certifications = mapApiCertifications(extractEmployeeCertifications(api));

  return {
    id: api.id,
    employeeId: api.employeeId,
    name: api.name,
    email: api.email,
    contactNo: api.contactNo,
    designation: api.designation?.trim() || "—",
    department: api.department?.trim() || undefined,
    manager: managerName,
    managerId,
    leavePolicy: api.leavePolicy ?? undefined,
    leavePolicyId: api.leavePolicyId ?? undefined,
    status: api.status === "INACTIVE" ? "inactive" : "active",
    joinDate: api.joiningDate,
    yearsOfExperience: api.yearsOfExperience,
    employmentType: api.employmentType
      ? employmentTypeFromApi[api.employmentType]
      : undefined,
    workLocation: api.workLocation?.trim() || undefined,
    salary: mapApiSalary(api.salary),
    bank,
    bankStatus: inferBankStatus(bank, extractEmployeeBankStatus(api)),
    skills,
    skillsStatus: inferSkillsStatus(
      { skills, primarySkill, certifications },
      extractEmployeeSkillsStatus(api)
    ),
    primarySkill,
    certifications,
  };
}

export async function getManagersList(): Promise<ManagerOption[]> {
  const { data } = await API.get<GetManagersListResponse>("/admin/managers/list");

  if (!data.success) {
    throw new Error(data.message ?? "Failed to fetch managers");
  }

  return mapManagerOptions(data);
}

export async function getEmployeeManagerOptions(
  mode: "add" | "edit",
  employeeId?: string
): Promise<ManagerOption[]> {
  if (mode === "edit") {
    if (!employeeId) {
      throw new Error("Employee id is required to load managers");
    }

    const { data } = await API.post<GetManagersListResponse>(
      "/admin/set-employee-manager",
      { id: employeeId }
    );

    if (!data.success) {
      throw new Error(data.message ?? "Failed to fetch managers");
    }

    return mapManagerOptions(data);
  }

  const { data } = await API.get<GetManagersListResponse>(
    "/admin/set-employee-manager"
  );

  if (!data.success) {
    throw new Error(data.message ?? "Failed to fetch managers");
  }

  return mapManagerOptions(data);
}

export async function loadEmployeesPageData(
  filters?: EmployeeListFilters
): Promise<{
  employees: Employee[];
  managers: ManagerOption[];
}> {
  const [employees, managers] = await Promise.all([
    fetchEmployeesFromApi(filters),
    getManagersList(),
  ]);

  return { employees, managers };
}

export async function getEmployees(
  filters?: EmployeeListFilters
): Promise<Employee[]> {
  const { employees } = await loadEmployeesPageData(filters);
  return employees;
}

export async function createEmployee(
  input: CreateEmployeeInput
): Promise<Employee> {
  const payload = buildEmployeePayload(input, { includePassword: true });

  const { data } = await API.post<EmployeeMutationResponse>(
    "/admin/employees",
    payload
  );

  if (!data.success) {
    throw new Error(data.message ?? "Failed to create employee");
  }

  return mapApiEmployeeToEmployee(data.employee);
}

export async function updateEmployee(
  id: string,
  input: UpdateEmployeeInput
): Promise<Employee> {
  const payload = buildEmployeePayload(input);

  const { data } = await API.put<EmployeeMutationResponse>(
    `/admin/employees/${id}`,
    payload
  );

  if (!data.success) {
    throw new Error(data.message ?? "Failed to update employee");
  }

  return mapApiEmployeeToEmployee(data.employee);
}

export async function deleteEmployee(id: string): Promise<void> {
  const { data } = await API.delete<DeleteEmployeeResponse>(
    `/admin/employees/${id}`
  );

  if (!data.success) {
    throw new Error(data.message ?? "Failed to delete employee");
  }
}

export function buildEmployeeEditInput(employee: Employee): UpdateEmployeeInput {
  return {
    name: employee.name,
    email: employee.email,
    contactNo: employee.contactNo ?? "",
    joiningDate: employee.joinDate.slice(0, 10),
    designation:
      employee.designation === "—" ? undefined : employee.designation || undefined,
    department: employee.department,
    managerId: employee.managerId ? employee.managerId : null,
    yearsOfExperience: employee.yearsOfExperience,
    employmentType: employee.employmentType,
    workLocation: employee.workLocation,
    salary: employee.salary,
    bank: employee.bank,
    skills: employee.skills,
    primarySkill: employee.primarySkill,
    certifications: employee.certifications,
  };
}

export async function updateEmployeeStatus(
  employee: Employee,
  status: EmployeeStatus
): Promise<Employee> {
  return updateEmployee(employee.id, {
    ...buildEmployeeEditInput(employee),
    status,
  });
}

export function isEmployeeEmailTaken(
  email: string,
  employees: Employee[],
  excludeId?: string
): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  return employees.some(
    (employee) =>
      employee.id !== excludeId &&
      employee.email.trim().toLowerCase() === normalized
  );
}

function parseEmailAvailability(data: EmailAvailabilityResponse): boolean {
  if (data.available !== undefined) {
    return data.available;
  }

  if (data.isAvailable !== undefined) {
    return data.isAvailable;
  }

  if (data.exists !== undefined) {
    return !data.exists;
  }

  return true;
}

export async function checkEmailAvailability(email: string): Promise<boolean> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    return true;
  }

  const { data } = await API.get<EmailAvailabilityResponse>(
    "/admin/employees/email-availability",
    { params: { email: trimmed } }
  );

  if (!data.success) {
    throw new Error(data.message ?? "Failed to check email availability");
  }

  return parseEmailAvailability(data);
}

export async function validateEmployeeEmailAvailability(
  email: string,
  options?: { originalEmail?: string }
): Promise<string | null> {
  const trimmed = email.trim();
  if (!trimmed) {
    return null;
  }

  if (
    options?.originalEmail &&
    trimmed.toLowerCase() === options.originalEmail.trim().toLowerCase()
  ) {
    return null;
  }

  const available = await checkEmailAvailability(trimmed);
  return available ? null : "An employee with this email already exists";
}

export async function getEmployeePendingLeaveCount(
  employeeName: string
): Promise<number> {
  const { getAdminLeaveRequests } = await import("@/lib/leave-requests");
  const requests = await getAdminLeaveRequests({
    employeeName,
    status: "pending",
  });
  return requests.length;
}

async function mutateEmployeeApproval(
  id: string,
  action: "approve-bank" | "reject-bank" | "approve-skills" | "reject-skills"
): Promise<Employee> {
  const { data } = await API.post<EmployeeMutationResponse>(
    `/admin/employees/${id}/${action}`
  );

  if (!data.success) {
    throw new Error(data.message ?? "Failed to update approval status");
  }

  return mapApiEmployeeToEmployee(data.employee);
}

export function approveEmployeeBank(id: string): Promise<Employee> {
  return mutateEmployeeApproval(id, "approve-bank");
}

export function rejectEmployeeBank(id: string): Promise<Employee> {
  return mutateEmployeeApproval(id, "reject-bank");
}

export function approveEmployeeSkills(id: string): Promise<Employee> {
  return mutateEmployeeApproval(id, "approve-skills");
}

export function rejectEmployeeSkills(id: string): Promise<Employee> {
  return mutateEmployeeApproval(id, "reject-skills");
}
