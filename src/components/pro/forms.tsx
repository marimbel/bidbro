"use client";
// Phase 2 create/edit forms. Each validates with Zod (same rules the RPCs enforce) and dispatches one store action;
// in connected mode the same action maps to an RPC via src/lib/data/supabase-actions.ts.
import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm, type DefaultValues, type FieldValues, type Path, type UseFormRegister, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Copy, Plus, X } from "lucide-react";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useDemo } from "@/lib/demo/store";
import type { Action } from "@/lib/demo/state";
import * as D from "@/lib/demo/dataset";
import { BASE_PATH } from "@/lib/asset";

function Modal({ title, description, trigger, open, onOpenChange, children }: { title: string; description?: string; trigger: ReactNode; open: boolean; onOpenChange: (o: boolean) => void; children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <Dialog.Content className="fixed left-1/2 top-[8vh] z-50 max-h-[84vh] w-[min(94vw,520px)] -translate-x-1/2 overflow-y-auto rounded-bb bg-surface p-5 shadow-xl">
          <Dialog.Title className="pr-8 text-base font-semibold">{title}</Dialog.Title>
          {description ? <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
          <Dialog.Close className="absolute right-4 top-4 rounded p-1 hover:bg-bg" aria-label="Close"><X className="size-4" /></Dialog.Close>
          <div className="mt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field<T extends FieldValues>({ name, label, register, errors, type = "text", as, options, hint, ...rest }: {
  name: Path<T>; label: string; register: UseFormRegister<T>; errors: FieldErrors<T>; type?: string; as?: "textarea" | "select"; options?: [string, string][]; hint?: string;
} & Record<string, unknown>) {
  const id = `f-${String(name)}`;
  const err = errors[name]?.message as string | undefined;
  const common = { id, "aria-invalid": !!err, "aria-describedby": err ? `${id}-e` : undefined, ...register(name, type === "number" ? { valueAsNumber: true } : undefined), ...rest };
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      {as === "textarea" ? <Textarea {...common} /> : as === "select" ? <Select {...common}>{options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select> : <Input type={type} {...common} />}
      {hint && !err && <span className="text-xs text-muted">{hint}</span>}
      {err && <span id={`${id}-e`} className="text-xs text-danger">{err}</span>}
    </div>
  );
}

/** Generic create form: schema → action. */
function useCreateForm<S extends z.ZodObject>(schema: S, defaults: DefaultValues<z.infer<S>>) {
  return useForm<z.infer<S>>({ resolver: zodResolver(schema as never) as never, defaultValues: defaults });
}

const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const money = z.number({ error: "Enter an amount" }).min(0).max(10_000_000);

// ---------------------------------------------------------------------------
const CustomerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the customer's name").max(120),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(200),
  city: z.string().trim().max(80),
  source: z.enum(["manual", "referral", "website", "repeat", "other"]),
  invite: z.boolean(),
});

export function NewCustomerDialog() {
  const { dispatch, state } = useDemo();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const f = useCreateForm(CustomerSchema, { fullName: "", email: "", phone: "", address: "", city: "", source: "referral", invite: true });
  const [awaiting, setAwaiting] = useState<number | null>(null);
  // create_customer prepends the new record; pick it up once the store re-renders.
  useEffect(() => { if (awaiting !== null && state.customers.length > awaiting) { setCreated(state.customers[0].id); setAwaiting(null); } }, [awaiting, state.customers]);
  const createdCustomer = state.customers.find((c) => c.id === created);
  return (
    <Modal title={created ? "Customer added" : "New customer"} description={created ? undefined : "Bring an existing customer into BidBro — no marketplace needed."} open={open}
      onOpenChange={(o) => { setOpen(o); if (!o) { setCreated(null); setCopied(false); f.reset(); } }} trigger={<Button><Plus /> New customer</Button>}>
      {createdCustomer ? (
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-2 text-success"><Check className="size-4" /> {createdCustomer.fullName} was added.</p>
          {createdCustomer.invite ? (<>
            <p>Secure portal invitation (expires {new Date(createdCustomer.invite.expiresAt).toLocaleDateString()}). In production it is emailed; only a hash of the token is stored.</p>
            <div className="flex gap-2"><Input readOnly value={createdCustomer.invite.link} aria-label="Invitation link" className="font-mono text-xs" />
              <Button variant="secondary" onClick={() => { navigator.clipboard?.writeText(createdCustomer.invite!.link); setCopied(true); }}>{copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}</Button></div>
          </>) : <p className="text-muted">No invitation sent. You can invite them later from the customer list.</p>}
          <Button onClick={() => setOpen(false)}>Done</Button>
        </div>
      ) : (
        <form className="grid gap-3" noValidate onSubmit={f.handleSubmit((v) => {
          const err = dispatch({ type: "create_customer", customer: { fullName: v.fullName, email: v.email || undefined, phone: v.phone || undefined, address: v.address || undefined, city: v.city || undefined, source: v.source },
            invite: v.invite, origin: location.origin + BASE_PATH });
          setError(err);
          if (!err) setAwaiting(state.customers.length);
        })}>
          <Field<z.infer<typeof CustomerSchema>> name="fullName" label="Full name" register={f.register} errors={f.formState.errors} autoComplete="off" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field<z.infer<typeof CustomerSchema>> name="email" label="Email" type="email" register={f.register} errors={f.formState.errors} />
            <Field<z.infer<typeof CustomerSchema>> name="phone" label="Phone" register={f.register} errors={f.formState.errors} />
          </div>
          <Field<z.infer<typeof CustomerSchema>> name="address" label="Street address" register={f.register} errors={f.formState.errors} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field<z.infer<typeof CustomerSchema>> name="city" label="City" register={f.register} errors={f.formState.errors} />
            <Field<z.infer<typeof CustomerSchema>> name="source" label="Source" as="select" options={[["referral", "Referral"], ["repeat", "Repeat customer"], ["website", "Website"], ["manual", "Walk-in / phone"], ["other", "Other"]]} register={f.register} errors={f.formState.errors} />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" {...f.register("invite")} /> Create a secure portal invitation link (requires email)</label>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="justify-self-start">Add customer</Button>
        </form>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const ProjectSchema = z.object({
  customerId: z.string().min(1, "Choose a customer"),
  title: z.string().trim().min(3, "Give the project a name").max(200),
  category: z.enum(["kitchen", "bathroom", "addition", "roofing", "flooring", "exterior", "basement", "whole_home", "other"]),
  address: z.string().trim().min(3, "Enter the job address").max(200),
  city: z.string().trim().min(2, "Enter the city").max(80),
  startDate: z.string().min(1, "Pick a start date"),
  targetDate: z.string().min(1, "Pick a target date"),
  contract: money,
  description: z.string().trim().max(2000),
}).refine((v) => v.targetDate >= v.startDate, { path: ["targetDate"], message: "Target must be on or after the start date" });

export function NewProjectDialog() {
  const { dispatch, state } = useDemo();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  type V = z.infer<typeof ProjectSchema>;
  const f = useForm<V>({ resolver: zodResolver(ProjectSchema), defaultValues: { customerId: "", title: "", category: "bathroom", address: "", city: "", startDate: plusDays(7), targetDate: plusDays(35), contract: 0, description: "" } });
  return (
    <Modal title="New project" description="Create a project for a customer you already work with." open={open} onOpenChange={(o) => { setOpen(o); if (!o) f.reset(); }} trigger={<Button><Plus /> New project</Button>}>
      <form className="grid gap-3" noValidate onSubmit={f.handleSubmit((v) => {
        const err = dispatch({ type: "create_project", actorId: D.U.priya.id, project: { ...v, contractCents: Math.round(v.contract * 100) || undefined } });
        setError(err); if (!err) { setOpen(false); f.reset(); }
      })}>
        <Field<V> name="customerId" label="Customer" as="select" options={[["", "Choose…"], ...state.customers.map((c) => [c.id, c.fullName] as [string, string])]} register={f.register} errors={f.formState.errors} />
        <Field<V> name="title" label="Project name" register={f.register} errors={f.formState.errors} placeholder="e.g. Castillo primary bath" />
        <Field<V> name="category" label="Type" as="select" options={[["kitchen", "Kitchen"], ["bathroom", "Bathroom"], ["addition", "Addition"], ["roofing", "Roofing"], ["flooring", "Flooring"], ["exterior", "Exterior"], ["basement", "Basement"], ["whole_home", "Whole home"], ["other", "Other"]]} register={f.register} errors={f.formState.errors} />
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]"><Field<V> name="address" label="Job address" register={f.register} errors={f.formState.errors} /><Field<V> name="city" label="City" register={f.register} errors={f.formState.errors} /></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field<V> name="startDate" label="Start" type="date" register={f.register} errors={f.formState.errors} />
          <Field<V> name="targetDate" label="Target completion" type="date" register={f.register} errors={f.formState.errors} />
          <Field<V> name="contract" label="Contract ($)" type="number" step="1" min="0" register={f.register} errors={f.formState.errors} hint="0 if not signed yet" />
        </div>
        <Field<V> name="description" label="Scope notes" as="textarea" register={f.register} errors={f.formState.errors} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" className="justify-self-start">Create project</Button>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const TaskSchema = z.object({
  title: z.string().trim().min(3, "Describe the task").max(200),
  phase: z.string().trim().min(2, "Enter a phase").max(60),
  assignedTo: z.string(),
  date: z.string().min(1, "Pick a date"),
  hours: z.number({ error: "Enter hours" }).min(0.25, "At least 0.25 h").max(80),
  customerVisible: z.boolean(),
  instructions: z.string().trim().max(2000),
});

export function NewTaskDialog({ projectId }: { projectId: string }) {
  const { dispatch, state } = useDemo();
  const [open, setOpen] = useState(false);
  type V = z.infer<typeof TaskSchema>;
  const f = useForm<V>({ resolver: zodResolver(TaskSchema), defaultValues: { title: "", phase: "General", assignedTo: "", date: today(), hours: 2, customerVisible: false, instructions: "" } });
  const team = state.people.filter((p) => p.orgId === D.IDS.org && ["foreman", "employee", "subcontractor"].includes(p.role ?? ""));
  return (
    <Modal title="New task" open={open} onOpenChange={(o) => { setOpen(o); if (!o) f.reset(); }} trigger={<Button size="sm" variant="secondary"><Plus /> Add task</Button>}>
      <form className="grid gap-3" noValidate onSubmit={f.handleSubmit((v) => {
        dispatch({ type: "create_task", actorId: D.U.priya.id, task: { projectId, ...v, assignedTo: v.assignedTo || undefined, instructions: v.instructions || undefined } });
        setOpen(false); f.reset();
      })}>
        <Field<V> name="title" label="Task" register={f.register} errors={f.formState.errors} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field<V> name="phase" label="Phase" register={f.register} errors={f.formState.errors} />
          <Field<V> name="assignedTo" label="Assign to" as="select" options={[["", "Unassigned"], ...team.map((p) => [p.id, `${p.fullName}${p.status === "invited" ? " (invited)" : ""}`] as [string, string])]} register={f.register} errors={f.formState.errors} />
          <Field<V> name="date" label="Date" type="date" register={f.register} errors={f.formState.errors} />
          <Field<V> name="hours" label="Estimated hours" type="number" step="0.25" register={f.register} errors={f.formState.errors} />
        </div>
        <Field<V> name="instructions" label="Work instructions" as="textarea" register={f.register} errors={f.formState.errors} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4" {...f.register("customerVisible")} /> Show this task to the homeowner</label>
        <Button type="submit" className="justify-self-start">Add task</Button>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const EmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Enter a name").max(120),
  email: z.string().trim().email("Enter a valid email"),
  role: z.enum(["employee", "foreman", "subcontractor", "estimator", "office_admin", "project_manager"]),
  title: z.string().trim().min(2, "Enter a job title").max(80),
  trades: z.string().trim().max(200),
  hourlyRate: z.number({ error: "Enter a rate" }).min(0).max(500),
});

export function InviteEmployeeDialog() {
  const { dispatch } = useDemo();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  type V = z.infer<typeof EmployeeSchema>;
  const f = useForm<V>({ resolver: zodResolver(EmployeeSchema), defaultValues: { fullName: "", email: "", role: "employee", title: "", trades: "", hourlyRate: 30 } });
  return (
    <Modal title="Invite a team member" description="They'll get access to assigned jobs only. Pay rates are visible to authorized roles only." open={open}
      onOpenChange={(o) => { setOpen(o); if (!o) { f.reset(); setError(null); } }} trigger={<Button><Plus /> Invite member</Button>}>
      <form className="grid gap-3" noValidate onSubmit={f.handleSubmit((v) => {
        const err = dispatch({ type: "invite_employee", person: { fullName: v.fullName, email: v.email, role: v.role, title: v.title,
          trades: v.trades.split(",").map((t) => t.trim()).filter(Boolean), hourlyRateCents: v.role === "subcontractor" ? undefined : Math.round(v.hourlyRate * 100) } });
        setError(err); if (!err) { setOpen(false); f.reset(); }
      })}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field<V> name="fullName" label="Full name" register={f.register} errors={f.formState.errors} />
          <Field<V> name="email" label="Email" type="email" register={f.register} errors={f.formState.errors} />
          <Field<V> name="role" label="Role" as="select" options={[["employee", "Employee"], ["foreman", "Foreman"], ["subcontractor", "Subcontractor"], ["estimator", "Estimator"], ["office_admin", "Office administrator"], ["project_manager", "Project manager"]]} register={f.register} errors={f.formState.errors} />
          <Field<V> name="title" label="Job title" register={f.register} errors={f.formState.errors} />
          <Field<V> name="trades" label="Trades" register={f.register} errors={f.formState.errors} hint="Comma-separated, e.g. tile, finish" />
          <Field<V> name="hourlyRate" label="Hourly rate ($)" type="number" step="0.5" register={f.register} errors={f.formState.errors} />
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" className="justify-self-start">Send invitation</Button>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const AssignmentSchema = z.object({
  personId: z.string().min(1, "Choose a person"),
  projectId: z.string(),
  kind: z.enum(["work", "inspection", "delivery", "time_off"]),
  date: z.string().min(1, "Pick a date"),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  notes: z.string().trim().max(300),
}).refine((v) => v.endTime > v.startTime, { path: ["endTime"], message: "End must be after start" })
  .refine((v) => v.kind === "time_off" || !!v.projectId, { path: ["projectId"], message: "Choose a project" });

export function NewAssignmentDialog() {
  const { dispatch, state } = useDemo();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  type V = z.infer<typeof AssignmentSchema>;
  const f = useForm<V>({ resolver: zodResolver(AssignmentSchema), defaultValues: { personId: "", projectId: "", kind: "work", date: today(), startTime: "07:00", endTime: "15:30", notes: "" } });
  const people = state.people.filter((p) => p.orgId === D.IDS.org && ["foreman", "employee", "subcontractor"].includes(p.role ?? ""));
  const projects = state.projects.filter((p) => !["completed", "cancelled"].includes(p.status));
  return (
    <Modal title="New assignment" description="Conflicts are flagged on the schedule; the employee is notified." open={open}
      onOpenChange={(o) => { setOpen(o); if (!o) { f.reset(); setError(null); } }} trigger={<Button><Plus /> Assign</Button>}>
      <form className="grid gap-3" noValidate onSubmit={f.handleSubmit((v) => {
        const start = new Date(`${v.date}T${v.startTime}`).toISOString(), end = new Date(`${v.date}T${v.endTime}`).toISOString();
        const err = dispatch({ type: "create_assignment", actorId: D.U.priya.id, assignment: { personId: v.personId, projectId: v.kind === "time_off" ? null : v.projectId, kind: v.kind, start, end, notes: v.notes || undefined } });
        setError(err); if (!err) { setOpen(false); f.reset(); }
      })}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field<V> name="personId" label="Person" as="select" options={[["", "Choose…"], ...people.map((p) => [p.id, p.fullName] as [string, string])]} register={f.register} errors={f.formState.errors} />
          <Field<V> name="kind" label="Type" as="select" options={[["work", "Job work"], ["inspection", "Inspection"], ["delivery", "Delivery"], ["time_off", "Time off"]]} register={f.register} errors={f.formState.errors} />
        </div>
        <Field<V> name="projectId" label="Project" as="select" options={[["", "—"], ...projects.map((p) => [p.id, `${p.code} · ${p.title}`] as [string, string])]} register={f.register} errors={f.formState.errors} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field<V> name="date" label="Date" type="date" register={f.register} errors={f.formState.errors} />
          <Field<V> name="startTime" label="Start" type="time" register={f.register} errors={f.formState.errors} />
          <Field<V> name="endTime" label="End" type="time" register={f.register} errors={f.formState.errors} />
        </div>
        <Field<V> name="notes" label="Notes" register={f.register} errors={f.formState.errors} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" className="justify-self-start">Add to schedule</Button>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const LeadSchema = z.object({
  title: z.string().trim().min(3, "Describe the job").max(160),
  customer: z.string().trim().min(2, "Enter a name").max(120),
  city: z.string().trim().min(2, "Enter a city").max(80),
  source: z.enum(["manual", "referral", "website", "repeat", "other"]),
  value: money,
  probability: z.number().int().min(0).max(100),
  next: z.string().trim().max(160),
});

export function NewLeadDialog() {
  const { dispatch } = useDemo();
  const [open, setOpen] = useState(false);
  type V = z.infer<typeof LeadSchema>;
  const f = useForm<V>({ resolver: zodResolver(LeadSchema), defaultValues: { title: "", customer: "", city: "", source: "referral", value: 10000, probability: 10, next: "First call" } });
  return (
    <Modal title="New lead" open={open} onOpenChange={(o) => { setOpen(o); if (!o) f.reset(); }} trigger={<Button><Plus /> New lead</Button>}>
      <form className="grid gap-3" noValidate onSubmit={f.handleSubmit((v) => {
        dispatch({ type: "create_lead", actorId: D.U.priya.id, lead: { title: v.title, customer: v.customer, city: v.city, source: v.source, valueCents: Math.round(v.value * 100), probability: v.probability, next: v.next || "—" } as Extract<Action, { type: "create_lead" }>["lead"] });
        setOpen(false); f.reset();
      })}>
        <Field<V> name="title" label="Job" register={f.register} errors={f.formState.errors} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field<V> name="customer" label="Customer" register={f.register} errors={f.formState.errors} />
          <Field<V> name="city" label="City" register={f.register} errors={f.formState.errors} />
          <Field<V> name="source" label="Source" as="select" options={[["referral", "Referral"], ["repeat", "Repeat"], ["website", "Website"], ["manual", "Manual"], ["other", "Other"]]} register={f.register} errors={f.formState.errors} />
          <Field<V> name="value" label="Estimated value ($)" type="number" register={f.register} errors={f.formState.errors} />
          <Field<V> name="probability" label="Probability (%)" type="number" register={f.register} errors={f.formState.errors} />
          <Field<V> name="next" label="Next action" register={f.register} errors={f.formState.errors} />
        </div>
        <Button type="submit" className="justify-self-start">Add lead</Button>
      </form>
    </Modal>
  );
}
