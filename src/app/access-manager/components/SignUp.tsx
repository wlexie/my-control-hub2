"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { IoIosArrowDown } from "react-icons/io";
import type { AxiosError } from "axios";
import api from "../../../utils/apiAuth";

/* ================= TYPES ================= */

interface ApiResponse {
  status: string;
  message: string;
  account_key?: string;
}

interface ApiErrorResponse {
  message?: string;
}

/* ================= SUCCESS POPUP ================= */

const SuccessPopup: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  response: ApiResponse | null;
}> = ({ isOpen, onClose, response }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-xl">
        <h2 className="mb-4 text-2xl font-bold text-gray-800">
          Request Submitted
        </h2>

        <p className="mb-2 text-gray-700">{response?.message}</p>

        {response?.account_key && (
          <p className="mb-4 text-sm text-gray-500">
            Account Key:{" "}
            <span className="font-medium">{response.account_key}</span>
          </p>
        )}

        <button
          onClick={onClose}
          className="mt-4 rounded-lg bg-gray-800 px-6 py-2 text-white hover:bg-gray-900"
        >
          Close
        </button>
      </div>
    </div>
  );
};

/* ================= SIGNUP COMPONENT ================= */

export default function Signup() {
  const [department, setDepartment] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [apiResponse, setApiResponse] = useState<ApiResponse | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const departments = [
    { value: "Tech", label: "Tech" },
    { value: "Finance", label: "Finance" },
    { value: "Customer Support", label: "Customer Support" },
    { value: "Compliance", label: "Compliance" },
  ];

  /* ================= HANDLERS ================= */

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleDepartmentSelect = (value: string) => {
    setDepartment(value);
    setIsDropdownOpen(false);
    if (error) setError(null);
  };

  const resetForm = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phoneNumber: "",
    });
    setDepartment("");
  };

  /* ================= SUBMIT ================= */

  const handleRequestAccess = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Previously the submit button was silently disabled until a department
    // was picked, which looked like "sign up does nothing". Tell the user instead.
    if (!department) {
      setError("Please select your department.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // The backend reads these as query parameters (@RequestParam), not a JSON
      // body. Sending them as JSON caused "400 must not be null".
      const response = await api.post<ApiResponse>(
        "/account/save-system-user",
        null,
        {
          params: {
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            email: formData.email.trim(),
            phoneNumber: formData.phoneNumber.trim(),
            department,
          },
        },
      );

      setApiResponse(response.data);

      const status = String(response.data?.status ?? "").toLowerCase();
      if (status === "error" || status === "failed" || status === "failure") {
        setError(
          response.data.message || "Request was rejected by the server.",
        );
      } else {
        setIsPopupOpen(true);
        resetForm();
      }
    } catch (err: unknown) {
      const error = err as AxiosError<ApiErrorResponse>;
      console.error("Sign-up request failed:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      if (!error.response) {
        // No response at all: server unreachable, CORS blocked, or offline.
        setError(
          "Could not reach the server (network or CORS issue). Please try again or contact the tech team.",
        );
      } else {
        const data = error.response.data as
          | (ApiErrorResponse & {
              Message?: string;
              error?: string;
              errors?: unknown;
              detail?: string;
              field?: string;
              Field?: string;
              fieldName?: string;
              FieldName?: string;
            })
          | string
          | undefined;

        let detail: string | undefined;
        if (typeof data === "string") {
          detail = data;
        } else if (data) {
          // Backend returns e.g. { "Message": "must not be null", "Field": "..." }
          const field =
            data.field || data.Field || data.fieldName || data.FieldName;
          const msg = data.message || data.Message;
          detail =
            (msg && field ? `${field}: ${msg}` : msg) ||
            data.detail ||
            data.error ||
            (Array.isArray(data.errors)
              ? data.errors
                  .map((e) =>
                    typeof e === "string"
                      ? e
                      : ((e as { defaultMessage?: string; message?: string })
                          ?.defaultMessage ??
                        (e as { message?: string })?.message),
                  )
                  .filter(Boolean)
                  .join(", ")
              : undefined);
        }

        setError(
          `${detail || "Request failed"} (HTTP ${error.response.status})`,
        );
      }
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div className="flex min-h-screen w-full bg-white font-poppins">
      {/* LEFT IMAGE */}
      <div className="relative hidden w-1/2 md:block">
        <Image
          src="/user-access/images/lady.png"
          alt="Person using a phone"
          fill
          className="object-cover"
          priority
        />
      </div>

      {/* RIGHT FORM */}
      <div className="flex w-full flex-col justify-center space-y-6 overflow-y-auto p-8 md:w-1/2 md:p-20">
        <h2 className="flex items-center gap-3 text-3xl font-bold text-gray-800">
          <Image
            src="/user-access/images/logo.png"
            alt="Logo"
            width={35}
            height={30}
          />
          Control Hub
        </h2>

        <p className="text-2xl font-semibold text-gray-800">
          Request for Access
        </p>

        <p className="text-gray-500">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-600 underline">
            Login
          </Link>
        </p>

        <form className="space-y-4" onSubmit={handleRequestAccess}>
          <input
            name="firstName"
            placeholder="First Name"
            value={formData.firstName}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-gray-100 px-3 py-3 focus:ring-2 focus:ring-blue-500"
          />

          <input
            name="lastName"
            placeholder="Last Name"
            value={formData.lastName}
            onChange={handleChange}
            required
            className="w-full rounded-lg border  border-gray-100 px-3 py-3  focus:ring-2 focus:ring-blue-500"
          />

          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-gray-100 px-3 py-3  focus:ring-2 focus:ring-blue-500"
          />

          <input
            name="phoneNumber"
            placeholder="Phone Number"
            value={formData.phoneNumber}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-gray-100 px-3 py-3  focus:ring-2 focus:ring-blue-500"
          />

          {/* DEPARTMENT */}
          <div className="relative">
            <div
              className="flex cursor-pointer items-center justify-between rounded-lg border px-3 border-gray-100 px-3 py-3 "
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <span>{department || "Select Department"}</span>
              <IoIosArrowDown
                className={`transition-transform ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </div>

            {isDropdownOpen && (
              <div className="absolute z-10 mt-1 w-full rounded-lg border bg-white shadow">
                {departments.map((dept) => (
                  <div
                    key={dept.value}
                    onClick={() => handleDepartmentSelect(dept.value)}
                    className="cursor-pointer px-4 py-2 hover:bg-gray-100"
                  >
                    {dept.label}
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded bg-red-100 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full rounded-lg bg-gray-800 py-3 text-lg font-semibold text-white hover:bg-gray-900 disabled:opacity-50"
          >
            {loading ? "Processing..." : "Request for Access"}
          </button>
        </form>
      </div>

      <SuccessPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        response={apiResponse}
      />
    </div>
  );
}
