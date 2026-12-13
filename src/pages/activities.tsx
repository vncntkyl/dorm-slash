import PageHeader from "@/components/page-header"
import ActivityTabs from "@/layouts/activity-tabs"

function Activities() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader header="activities" />
      <main>
        <ActivityTabs />
      </main>
    </div>
  )
}

export default Activities
