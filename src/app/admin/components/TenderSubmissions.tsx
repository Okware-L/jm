"use client";

// components/TenderSubmissions.tsx
import { adminData } from "@/lib/api-client";
import React, { useEffect, useState } from "react";

interface TenderSubmission {
  id: string;
  name: string;
  company: string;
  email: string;
  category: string;
  message: string;
  timestamp: string;
}

const TenderSubmissions: React.FC = () => {
  const [submissions, setSubmissions] = useState<TenderSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubmissions = async () => {
    try {
      const all = await adminData.list<TenderSubmission>("tenderApplications");
      const submissionsData = all
        .sort((x, y) => String(y.timestamp ?? "").localeCompare(String(x.timestamp ?? "")))
        .slice(0, 100);
      setSubmissions(submissionsData);
    } catch (error) {
      console.error("Error fetching tender submissions: ", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await adminData.remove("tenderApplications", id);
      setSubmissions((prevSubmissions) =>
        prevSubmissions.filter((submission) => submission.id !== id),
      );
      console.log(`Tender submission with ID ${id} deleted successfully`);
    } catch (error) {
      console.error("Error deleting tender submission: ", error);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="mt-10">
      <h2 className="mb-4 text-2xl font-semibold">Tender Submissions</h2>
      <div className="overflow-x-auto rounded-lg bg-white shadow">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {[
                "Contact Person",
                "Company",
                "Email",
                "Tender Title",
                "Proposal",
                "Timestamp",
                "Actions",
              ].map((header) => (
                <th
                  key={header}
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {submissions.map((submission) => (
              <tr key={submission.id}>
                <td className="whitespace-nowrap px-6 py-4">
                  {submission.name}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  {submission.company}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  {submission.email}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  {submission.category}
                </td>
                <td className="px-6 py-4">
                  <a
                    href={submission.message}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-900"
                  >
                    View Proposal
                  </a>
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  {new Date(
                    new Date(submission.timestamp).getTime(),
                  ).toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <button
                    className="text-red-600 hover:text-red-900"
                    onClick={() => handleDelete(submission.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TenderSubmissions;
