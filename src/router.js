import { createWebHistory, createRouter } from "vue-router";

const routes = [
    {
        path: "/login",
        name: "Login",
        component: () => import("./views/auth/LoginView.vue"),
        meta: { guestOnly: true }
    },
    {
        path: "/",
        name: "Dashboard",
        component: () => import("./views/DashboardView.vue")
    },
    {
        path: "/dashboard",
        redirect: { name: "Dashboard" }
    },
    {
        path: "/about",
        name: "About",
        redirect: { name: "HostelDashboard" }
    },
    {
        path: "/hostel/dashboard",
        name: "HostelDashboard",
        component: () => import("./views/hostel/HostelDashboard.vue")
    },
    {
        path: "/hostels",
        name: "HostelsIndex",
        component: () => import("./views/hostel/hostels/HostelIndex.vue")
    },
    {
        path: "/hostels/create",
        name: "HostelCreate",
        component: () => import("./views/hostel/hostels/HostelCreate.vue")
    },
    {
        path: "/hostels/:id/edit",
        name: "HostelEdit",
        component: () => import("./views/hostel/hostels/HostelEdit.vue")
    },
    {
        path: "/hostels/:id",
        name: "HostelShow",
        component: () => import("./views/hostel/hostels/HostelShow.vue")
    },
    {
        path: "/hostel/floors",
        name: "HostelFloorsIndex",
        component: () => import("./views/hostel/floors/FloorIndex.vue")
    },
    {
        path: "/hostel/floors/create",
        name: "HostelFloorCreate",
        component: () => import("./views/hostel/floors/FloorCreate.vue")
    },
    {
        path: "/hostel/floors/:id/edit",
        name: "HostelFloorEdit",
        component: () => import("./views/hostel/floors/FloorEdit.vue")
    },
    {
        path: "/hostel/floors/:id",
        name: "HostelFloorShow",
        component: () => import("./views/hostel/floors/FloorShow.vue")
    },
    {
        path: "/hostel/rooms",
        name: "HostelRoomsIndex",
        component: () => import("./views/hostel/rooms/RoomIndex.vue")
    },
    {
        path: "/hostel/rooms/create",
        name: "HostelRoomCreate",
        component: () => import("./views/hostel/rooms/RoomCreate.vue")
    },
    {
        path: "/hostel/rooms/:id/edit",
        name: "HostelRoomEdit",
        component: () => import("./views/hostel/rooms/RoomEdit.vue")
    },
    {
        path: "/hostel/rooms/:id",
        name: "HostelRoomShow",
        component: () => import("./views/hostel/rooms/RoomShow.vue")
    },
    {
        path: "/hostel/beds",
        name: "HostelBedsIndex",
        component: () => import("./views/hostel/beds/BedIndex.vue")
    },
    {
        path: "/hostel/beds/create",
        name: "HostelBedCreate",
        component: () => import("./views/hostel/beds/BedCreate.vue")
    },
    {
        path: "/hostel/beds/:id/edit",
        name: "HostelBedEdit",
        component: () => import("./views/hostel/beds/BedEdit.vue")
    },
    {
        path: "/hostel/beds/:id",
        name: "HostelBedShow",
        component: () => import("./views/hostel/beds/BedShow.vue")
    },
    {
        path: "/hostel/allocations",
        name: "HostelAllocationsIndex",
        component: () => import("./views/hostel/allocations/AllocationIndex.vue")
    },
    {
        path: "/hostel/allocations/create",
        name: "HostelAllocationCreate",
        component: () => import("./views/hostel/allocations/AllocationCreate.vue")
    },
    {
        path: "/hostel/allocations/:id/edit",
        name: "HostelAllocationEdit",
        component: () => import("./views/hostel/allocations/AllocationEdit.vue")
    },
    {
        path: "/hostel/allocations/:id",
        name: "HostelAllocationShow",
        component: () => import("./views/hostel/allocations/AllocationShow.vue")
    },
    {
        path: "/hostel/fees",
        name: "HostelFeesIndex",
        component: () => import("./views/hostel/fees/HostelFeeIndex.vue")
    },
    {
        path: "/hostel/fees/create",
        name: "HostelFeeCreate",
        component: () => import("./views/hostel/fees/HostelFeeCreate.vue")
    },
    {
        path: "/hostel/fees/:id/edit",
        name: "HostelFeeEdit",
        component: () => import("./views/hostel/fees/HostelFeeEdit.vue")
    },
    {
        path: "/hostel/fees/:id",
        name: "HostelFeeShow",
        component: () => import("./views/hostel/fees/HostelFeeShow.vue")
    },
    {
        path: "/teacher-leaves",
        name: "TeacherLeaveAdminDashboard",
        component: () => import("./views/teacher-leaves/TeacherLeaveIndex.vue")
    },
    {
        path: "/teacher-leaves/apply",
        name: "TeacherLeaveCreate",
        component: () => import("./views/teacher-leaves/TeacherLeaveCreate.vue")
    },
    {
        path: "/teacher-leaves/status",
        name: "TeacherLeaveStatus",
        component: () => import("./views/teacher-leaves/TeacherLeaveStatus.vue")
    },
    {
        path: "/teacher-leaves/admin-pin",
        redirect: { name: "TeacherLeaveAdminDashboard" }
    },
    {
        path: "/teacher-leaves/admin/:id",
        name: "TeacherLeaveShow",
        component: () => import("./views/teacher-leaves/TeacherLeaveShow.vue")
    },
    {
        path: "/:pathMatch(.*)*",
        name: "NotConverted",
        component: () => import("./components/NotConverted.vue")
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

export default router;