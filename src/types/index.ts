export type UserRole = 'volunteer' | 'ngo' | 'admin';

export type NGOStatus = 'pending' | 'verified' | 'rejected';

export type EventStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'attended' | 'completed';

export type AttendanceStatus = 'present' | 'absent' | 'pending';

/**
 * Firestore Collection: users
 */
export interface User {
  uid: string;
  fullName?: string;
  displayName: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  role: UserRole;
  createdAt: string;
  updatedAt?: string;
  profileImage?: string;
  photoURL?: string;
  isActive?: boolean;
  status?: 'active' | 'suspended';
  // Volunteer profile attributes
  location?: string;
  bio?: string;
  skills?: string[];
  interests?: string[];
  totalHours?: number;
  completedActivitiesCount?: number;
  // NGO-specific reference
  ngoId?: string;
}

/**
 * Firestore Collection: ngos
 */
export interface NGO {
  id: string;
  uid?: string; // Maps to admin/manager user UID
  userId: string;
  organizationName?: string;
  name: string;
  description: string;
  address?: string;
  location: string;
  city: string;
  state?: string;
  country?: string;
  contactEmail: string;
  contactPhone: string;
  logo: string;
  coverImage?: string;
  mission: string;
  vision: string;
  verificationStatus?: NGOStatus;
  status: NGOStatus;
  website?: string;
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    linkedin?: string;
    instagram?: string;
  };
  causes: string[];
  registrationNumber?: string;
  foundedYear?: number;
  totalVolunteersEngaged?: number;
  totalEventsHosted?: number;
  totalHoursDelivered?: number;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Firestore Collection: campaigns
 */
export interface VolunteerEvent {
  id: string;
  campaignId?: string;
  ngoId: string;
  ngoName: string;
  ngoLogo?: string;
  title: string;
  description: string;
  category: 'Environment' | 'Education' | 'Healthcare' | 'Animal Welfare' | 'Disaster Relief' | 'Community Development' | 'Elderly Care' | 'Youth Mentorship' | 'Other';
  location?: string;
  address: string;
  city: string;
  locationType: 'on-site' | 'remote' | 'hybrid';
  requiredSkills?: string[];
  skillsRequired: string[];
  volunteersRequired?: number;
  requiredVolunteers: number;
  volunteersRegistered?: number;
  registeredCount: number;
  attendedCount?: number;
  startDate?: string;
  date: string; // YYYY-MM-DD
  endDate?: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  durationHours: number;
  applicationDeadline: string;
  status: EventStatus;
  bannerImage?: string;
  prerequisites?: string;
  perks?: string[];
  contactEmail?: string;
  contactPhone?: string;
  createdAt: string;
  updatedAt?: string;
}

// Alias for Campaign
export type Campaign = VolunteerEvent;

/**
 * Firestore Collection: applications
 */
export interface Application {
  id: string;
  applicationId?: string;
  campaignId?: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventCategory?: string;
  ngoId: string;
  ngoName: string;
  volunteerId: string;
  volunteerName: string;
  volunteerEmail: string;
  volunteerPhone?: string;
  skills: string[];
  motivationStatement: string;
  applicationStatus?: ApplicationStatus;
  status: ApplicationStatus;
  appliedAt: string;
  reviewedAt?: string;
  reviewRemarks?: string;
  attendanceStatus?: AttendanceStatus;
  verifiedHours?: number;
  certificateIssued?: boolean;
  certificateId?: string;
}

/**
 * Firestore Collection: attendance
 */
export interface AttendanceRecord {
  id: string;
  attendanceId?: string;
  campaignId?: string;
  eventId: string;
  eventTitle: string;
  volunteerId: string;
  volunteerName: string;
  volunteerEmail: string;
  ngoId: string;
  checkInTime?: string;
  checkOutTime?: string;
  scheduledHours: number;
  hoursWorked?: number;
  verifiedHours: number;
  attendanceStatus?: AttendanceStatus;
  status: AttendanceStatus;
  verifiedBy?: string;
  verifiedByNgo: boolean;
  verifiedAt?: string;
  notes?: string;
}

/**
 * Firestore Collection: volunteerHours
 */
export interface VolunteerHours {
  id: string;
  volunteerId: string;
  volunteerName: string;
  campaignId?: string;
  eventId: string;
  eventTitle: string;
  ngoId: string;
  ngoName: string;
  hours: number;
  category: string;
  verificationStatus?: 'verified' | 'pending' | 'rejected' | boolean;
  isVerified: boolean;
  createdAt?: string;
  date: string;
  verifiedAt?: string;
  verifiedBy: string;
}

/**
 * Firestore Collection: certificates
 */
export interface Certificate {
  id: string;
  certificateId?: string;
  volunteerId: string;
  volunteerName: string;
  volunteerEmail: string;
  ngoId: string;
  ngoName: string;
  ngoSignatoryTitle?: string;
  ngoSignatoryName?: string;
  campaignId?: string;
  eventId: string;
  activityName: string;
  category: string;
  totalHours?: number;
  totalVerifiedHours: number;
  completionDate: string;
  issuedAt: string;
  certificateUrl?: string;
  verificationCode: string;
  skillsDemonstrated?: string[];
}

/**
 * Firestore Collection: notifications
 */
export interface Notification {
  id: string;
  notificationId?: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'application' | 'certificate';
  isRead?: boolean;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface PlatformStats {
  totalVolunteers: number;
  totalNgos: number;
  activeNgos: number;
  pendingNgos: number;
  totalEvents: number;
  completedEvents: number;
  totalHoursCompleted: number;
  certificatesIssued: number;
  monthlyTrends: {
    month: string;
    volunteers: number;
    hours: number;
    events: number;
  }[];
  categoryBreakdown: {
    name: string;
    value: number;
  }[];
}
