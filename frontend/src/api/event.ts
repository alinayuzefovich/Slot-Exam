export type EventDto = {
  id: number;
  type: "Lab" | "Colloquium" | "Exam" | "Test";
  title: string;
};
// Additional event fields must be mapped after the backend agrees on full DTOs.
