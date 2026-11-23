export interface MonthBoundaries {
    startOfCurrentMonthUtc: Date;
    startOfNextMonthUtc: Date;
}
export declare function getKolkataMonthBoundaries(referenceDate?: Date): MonthBoundaries;
