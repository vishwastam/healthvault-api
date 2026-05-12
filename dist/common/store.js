"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
class Store {
    users = new Map();
    otpRequests = new Map();
    familyMembers = new Map();
    refreshTokens = new Map();
    reports = new Map();
    findUserByMobile(mobile) {
        return [...this.users.values()].find((u) => u.mobile === mobile);
    }
    findMembersByUser(userId) {
        return [...this.familyMembers.values()].filter((m) => m.userId === userId);
    }
    findReportsByMember(memberId) {
        return [...this.reports.values()]
            .filter((r) => r.memberId === memberId && r.status !== 'deleted')
            .sort((a, b) => new Date(b.testDate).getTime() - new Date(a.testDate).getTime());
    }
}
exports.db = new Store();
//# sourceMappingURL=store.js.map