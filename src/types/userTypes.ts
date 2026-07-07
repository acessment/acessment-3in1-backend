// User-related TypeScript types, modeled after the provided Java DTOs

import type { RoleEnum } from "../enums/role.enum.js";
import type { UserStatusEnum } from "../enums/userStatus.enum.js";
export interface CreateUserRequest {
    username: string;
    password: string;
    school?: string;
    classGroups?: string[];
    grade?: string;
    contact?: string;
}

export interface UserOptions {
    label: string;
    value: string;
}

export interface ExcelUser {
    username: string;
    school: any; // Replace with SchoolDto.SchoolResponseDto type if available
    grade: string;
    classGroups: any[]; // Replace with ClassGroupDto.ClassGroupResponse[] if available
}

export interface UpdateUserListRequest {
    id: string;
    status: UserStatusEnum;
    school?: string;
    classGroups: string[];
    grade?: string;
    contact?: string;
}

export interface UpdateCurrentUserRequest {
    grade?: string;
    contact?: string;
}

export interface AuthUserResponse {
    id: string;
    username: string;
    grade?: string;
    roles: RoleEnum[];
    contact?: string;
    status: UserStatusEnum;
    classGroups: string[];
    school?: string;
}

export interface UserFilter {
    status?: string;
    classGroupIds?: string[];
    keyword?: string;
    schoolIds?: string[];
    grades?: string[];
}

export interface DeleteUserListRequest {
    userIds: string[];
}

export interface AdminUpdateUserPasswordRequest {
    userId: string;
    newPassword: string;
}

export interface CurrentUserPasswordRequest {
    newPassword: string;
}
