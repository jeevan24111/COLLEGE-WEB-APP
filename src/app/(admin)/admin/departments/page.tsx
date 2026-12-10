"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2 } from "lucide-react";
import { getDepartments, saveDepartment } from "@/services/collegeService";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminDepartmentsPage() {
  const queryClient = useQueryClient();
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: getDepartments });

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [hodName, setHodName] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      toast.error("Department name and code are required.");
      return;
    }
    await saveDepartment({ name: name.trim(), code: code.trim(), hodName: hodName.trim() });
    setName("");
    setCode("");
    setHodName("");
    await queryClient.invalidateQueries({ queryKey: ["departments"] });
    toast.success("Department saved.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Configure academic departments and heads of department."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Departments" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add / Update Department</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="space-y-1">
                <Label>Department Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Information Science & Engineering" />
              </div>
              <div className="space-y-1">
                <Label>Code</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ISE" />
              </div>
              <div className="space-y-1">
                <Label>HOD Name</Label>
                <Input value={hodName} onChange={(e) => setHodName(e.target.value)} placeholder="Dr. ..." />
              </div>
              <Button type="submit" className="w-full">Save Department</Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {departments.map((d) => (
            <Card key={d.departmentId}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{d.code}</Badge>
                  <Badge variant="success">{d.status}</Badge>
                </div>
                <CardTitle className="mt-1 flex items-center gap-2 text-base">
                  <Building2 className="h-4 w-4 text-primary" />
                  {d.name}
                </CardTitle>
                <CardDescription>HOD: {d.hodName || "Not assigned"}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

