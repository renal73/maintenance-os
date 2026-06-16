import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PMFrequency, PMScheduleStatus } from "@prisma/client";

// POST /api/v1/jobs/generate-pm
// Protected by CRON_SECRET token validation
export async function POST(req: Request) {
  // Validate authorization
  const authHeader = req.headers.get("Authorization");
  const urlObj = new URL(req.url);
  const secretQuery = urlObj.searchParams.get("secret");
  const cronSecretHeader = req.headers.get("x-cron-secret");

  const expectedSecret = process.env.CRON_SECRET || "maintenance_os_cron_secret_2026";
  
  let isAuthorized = false;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    isAuthorized = authHeader.split(" ")[1] === expectedSecret;
  } else if (cronSecretHeader) {
    isAuthorized = cronSecretHeader === expectedSecret;
  } else if (secretQuery) {
    isAuthorized = secretQuery === expectedSecret;
  }

  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized cron execution" }, { status: 401 });
  }

  try {
    // Target date is H+3 (3 days from now)
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 3);
    targetDate.setHours(0, 0, 0, 0); // normalize time to midnight local/UTC

    // Fetch all active templates
    const templates = await prisma.pMTemplate.findMany({
      where: { isActive: true },
    });

    let generatedCount = 0;
    const logs: string[] = [];

    for (const template of templates) {
      // Evaluate recurrence criteria for targetDate
      let isDue = false;

      const createdDate = new Date(template.createdAt);
      createdDate.setHours(0, 0, 0, 0);

      // We only generate schedules on or after the template creation date
      if (targetDate >= createdDate) {
        switch (template.frequency) {
          case PMFrequency.DAILY:
            isDue = true;
            break;
          
          case PMFrequency.WEEKLY:
            isDue = targetDate.getDay() === createdDate.getDay();
            break;
          
          case PMFrequency.MONTHLY:
            isDue = targetDate.getDate() === createdDate.getDate();
            break;
          
          case PMFrequency.QUARTERLY: {
            const diffMonths = (targetDate.getFullYear() - createdDate.getFullYear()) * 12 + (targetDate.getMonth() - createdDate.getMonth());
            isDue = targetDate.getDate() === createdDate.getDate() && diffMonths % 3 === 0;
            break;
          }

          case PMFrequency.YEARLY:
            isDue = targetDate.getDate() === createdDate.getDate() && targetDate.getMonth() === createdDate.getMonth();
            break;
        }
      }

      if (isDue) {
        // Check if schedule already exists for this template & target date to avoid duplicates
        const existingSchedule = await prisma.pMSchedule.findFirst({
          where: {
            templateId: template.id,
            scheduledDate: targetDate,
          },
        });

        if (!existingSchedule) {
          // Clone checklist items and map to schedule checklist status format
          const templateChecklist = template.checklistItems as any[];
          const checklistData = templateChecklist.map((item: any) => ({
            id: item.id,
            label: item.label,
            checked: false,
            note: null,
          }));

          // Create PM Schedule
          await prisma.pMSchedule.create({
            data: {
              templateId: template.id,
              scheduledDate: targetDate,
              assignedToId: template.defaultTechnicianId,
              status: PMScheduleStatus.PENDING,
              checklistData,
            },
          });

          generatedCount++;
          logs.push(`Generated schedule for template "${template.name}" on date ${targetDate.toISOString().split("T")[0]}`);
        } else {
          logs.push(`Schedule already exists for template "${template.name}" on date ${targetDate.toISOString().split("T")[0]}`);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully executed PM Generation job. Generated ${generatedCount} schedules.`,
      targetDate: targetDate.toISOString().split("T")[0],
      logs,
    });
  } catch (error: any) {
    console.error("Failed to run PM generation job:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate PM schedules" },
      { status: 500 }
    );
  }
}
