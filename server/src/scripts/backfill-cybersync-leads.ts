import * as cs from "../repositories/cybersync-store.js";
import { backfillCyberLeads } from "../services/cybersync-leads.js";

async function main() {
  const students = cs.adminListStudents("");
  const requests = cs.adminListCollegeRequests();
  const result = await backfillCyberLeads({
    students: students.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone,
      collegeName: s.collegeName,
      degree: s.degree,
      branch: s.branch,
      year: s.year,
      createdAt: s.createdAt,
    })),
    requests: requests.map((r) => ({
      id: r.id,
      collegeName: r.collegeName,
      contactName: r.contactName,
      officialEmail: r.officialEmail,
      phone: r.phone,
      city: r.city,
      state: r.state,
      createdAt: r.createdAt,
    })),
  });
  console.log(JSON.stringify(result));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
