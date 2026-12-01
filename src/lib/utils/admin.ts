// Admin access control utilities. Only the configured site owner can manage content.

import { authState } from "$lib/auth.svelte";
import type { User } from "$lib/types";

const OWNER_EMAIL = "swen93562@gmail.com";

/**
 * Check if the current user has admin privileges
 */
export function isAdmin(user?: User | null): boolean {
  const currentUser = user ?? authState.user;
  return currentUser?.email?.toLowerCase() === OWNER_EMAIL;
}

/**
 * Check if the current user has instructor privileges
 */
export function isInstructor(user?: User | null): boolean {
  return isAdmin(user);
}

/**
 * Check if user can manage courses (admin or instructor)
 */
export function canManageCourses(user?: User | null): boolean {
  return isInstructor(user);
}

/**
 * Check if user can manage all courses (admin only)
 */
export function canManageAllCourses(user?: User | null): boolean {
  return isAdmin(user);
}

/**
 * Check if user can manage a specific course
 */
export function canManageCourse(
  courseInstructorId: string,
  user?: User | null,
): boolean {
  const currentUser = user ?? authState.user;

  if (!currentUser) return false;

  return isAdmin(currentUser);
}

/**
 * Get user's access level
 */
export function getUserAccessLevel(
  user?: User | null,
): "admin" | "instructor" | "student" {
  const currentUser = user ?? authState.user;
  return currentUser?.role ?? "student";
}

/**
 * Check if user has elevated privileges (admin or instructor)
 */
export function hasElevatedPrivileges(user?: User | null): boolean {
  return isInstructor(user);
}
