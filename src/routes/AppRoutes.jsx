import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import DashboardLayout from '../layouts/DashboardLayout';
import TLLayout from '../layouts/TLLayout';
import AdminLayout from '../layouts/AdminLayout';

import RoleBasedRoute from './RoleBasedRoute';

const LoginPage = lazy(() => import('../pages/auth/Login').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('../pages/auth/Register'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPassword'));

const DevDashboard = lazy(() => import('../pages/developer/DevDashboard'));
const TaskQueue = lazy(() => import('../pages/developer/TaskQueue'));
const TaskDetail = lazy(() => import('../pages/developer/TaskDetail'));
const CodingWorkspace = lazy(() => import('../pages/developer/CodingWorkspace'));
const SessionResults = lazy(() => import('../pages/developer/SessionResults'));
const Analytics = lazy(() => import('../pages/developer/Analytics'));
const SkillDevelopment = lazy(() => import('../pages/developer/SkillDevelopment'));

const TLTeamOverview = lazy(() => import('../pages/team-leader/TLTeamOverview'));
const TLDevProfile = lazy(() => import('../pages/team-leader/TLDevProfile'));
const TLTaskManagement = lazy(() => import('../pages/team-leader/TLTaskManagement'));
const TLAssignments = lazy(() => import('../pages/team-leader/TLAssignments'));
const TLTaskEdit = lazy(() => import('../pages/team-leader/TLTaskEdit'));

const AdminPlatformOverview = lazy(() => import('../pages/admin/AdminPlatformOverview'));
const AdminUsersAndRoles = lazy(() => import('../pages/admin/AdminUsersAndRoles'));
const AdminTeamAnalytics = lazy(() => import('../pages/admin/AdminTeamAnalytics'));

export const AppRoutes = () => {
    return (
        <Suspense fallback={
            <div className="min-h-screen p-6" role="status" aria-live="polite">
                <span className="sr-only">Loading page...</span>
                <div className="mx-auto max-w-7xl animate-pulse space-y-4">
                    <div className="h-8 w-1/3 rounded bg-slate-200" />
                    <div className="h-40 rounded-2xl bg-slate-100" />
                </div>
            </div>
        }>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />

                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                <Route element={<RoleBasedRoute allowedRoles={['developer']}><DashboardLayout /></RoleBasedRoute>}>
                    <Route path="/dashboard" element={<DevDashboard />} />
                    <Route path="/tasks" element={<TaskQueue />} />
                    <Route path="/tasks/:taskId" element={<TaskDetail />} />
                    <Route path="/workspace/:taskId" element={<CodingWorkspace />} />
                    <Route path="/workspace/:taskId/results/:sessionId" element={<SessionResults />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/skills" element={<SkillDevelopment />} />
                </Route>

                <Route element={<RoleBasedRoute allowedRoles={['team_lead']}><TLLayout /></RoleBasedRoute>}>
                    <Route path="/tl/overview" element={<TLTeamOverview />} />
                    <Route path="/tl/tasks" element={<TLTaskManagement />} />
                    <Route path="/tl/tasks/:taskId" element={<TLTaskEdit />} />
                    <Route path="/tl/assignments" element={<TLAssignments />} />
                    <Route path="/tl/dev-profile/:devId" element={<TLDevProfile />} />
                </Route>

                <Route element={<RoleBasedRoute allowedRoles={['admin']}><AdminLayout /></RoleBasedRoute>}>
                    <Route path="/admin/overview" element={<AdminPlatformOverview />} />
                    <Route path="/admin/users" element={<AdminUsersAndRoles />} />
                    <Route path="/admin/analytics" element={<AdminTeamAnalytics />} />
                </Route>

                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </Suspense>
    );
};