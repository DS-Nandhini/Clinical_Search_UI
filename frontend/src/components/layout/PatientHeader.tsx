import { User, Calendar, Phone, MapPin, Activity } from 'lucide-react';
import type { LabResult } from '@/types/api';

interface PatientHeaderProps {
  patient?: LabResult;
  isLoading?: boolean;
}

/**
 * Patient Header Component
 * Displays patient demographic information after UHID search
 */
export const PatientHeader = ({ patient, isLoading }: PatientHeaderProps) => {
  if (isLoading) {
    return (
      <div className="animate-pulse rounded-lg border border-secondary-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-secondary-200"></div>
          <div className="flex-1 space-y-2">
            <div className="h-6 w-48 rounded bg-secondary-200"></div>
            <div className="h-4 w-32 rounded bg-secondary-200"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="rounded-lg border border-secondary-200 bg-secondary-50 p-6 text-center">
        <User className="mx-auto h-12 w-12 text-secondary-400" />
        <p className="mt-2 text-sm text-secondary-600">
          Search for a patient by UHID to view details
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-secondary-200 bg-white p-6 shadow-sm">
      <div className="flex items-start gap-6">
        {/* Patient Avatar */}
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
          <User className="h-8 w-8 text-primary-600" />
        </div>

        {/* Patient Details */}
        <div className="flex-1">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-secondary-900">{patient.patient_name}</h2>
              <p className="text-sm text-secondary-500">UHID: {patient.uhid}</p>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-green-100 px-3 py-1">
              <Activity className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">Active</span>
            </div>
          </div>

          {/* Demographics Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-100">
                <User className="h-5 w-5 text-secondary-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500">Age / Gender</p>
                <p className="text-sm font-semibold text-secondary-900">
                  {patient.age} / {patient.sex}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-100">
                <Activity className="h-5 w-5 text-secondary-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500">Episode Type</p>
                <p className="text-sm font-semibold text-secondary-900">
                  {patient.episode_type || 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-100">
                <Calendar className="h-5 w-5 text-secondary-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500">Last Visit</p>
                <p className="text-sm font-semibold text-secondary-900">
                  {patient.result_datetime
                    ? new Date(patient.result_datetime).toLocaleDateString()
                    : 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-100">
                <Phone className="h-5 w-5 text-secondary-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500">Contact</p>
                <p className="text-sm font-semibold text-secondary-900">Not Available</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientHeader;
