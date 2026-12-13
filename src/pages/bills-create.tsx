import Details from "@/components/bills/details"
import Review from "@/components/bills/review"
import Split from "@/components/bills/split"
import PageHeader from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { useGroup } from "@/hooks/use-connections"
import { useCreateBill } from "@/hooks/use-transactions"
import { useAuth } from "@/providers/auth-provider"
import {
  type Bill,
  type BillForm,
  defaultBill,
  getMemberOptions,
} from "@/types/bills"
import {
  HandCoinsIcon,
  InfoIcon,
  ReceiptIcon,
  CheckIcon,
  SpinnerIcon,
} from "@phosphor-icons/react"
import { cn } from "cn"
import { serverTimestamp } from "firebase/firestore"
import { useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"

const stepMap = [
  {
    step: 1,
    label: "Details",
    icon: InfoIcon,
  },
  {
    step: 2,
    label: "Split",
    icon: HandCoinsIcon,
  },
  {
    step: 3,
    label: "Review",
    icon: ReceiptIcon,
  },
]

function BillsCreate() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [currentStep, setCurrentStep] = useState(1)
  const { mutate: createBill, isPending } = useCreateBill()
  const navigate = useNavigate()
  const [bill, setBill] = useState<BillForm>({
    ...defaultBill,
    paid_by_id: user?.uid ?? "",
    group_id: searchParams.get("group") ?? "",
  })

  const { data: group } = useGroup(bill.group_id)

  const members = useMemo(() => {
    return group?.members ?? []
  }, [group])

  useEffect(() => {
    if (!group || !user) return

    setBill((prev) => ({
      ...prev,
      paid_by_id: user.uid,
      members: group.members.map((member) => {
        const existing = prev.members.find((m) => m.id === member.id)

        return {
          id: member.id,
          amount: 0,
          payment_status: "unpaid",
          options: getMemberOptions(
            prev.split_method,
            existing?.options ?? null
          ),
        }
      }),
    }))
  }, [group, user])

  const isFirstStep = currentStep === 1
  const isLastStep = currentStep === stepMap.length

  const handleCreateBill = () => {
    if (!user) return
    const billData: Omit<Bill, "id"> = {
      ...bill,
      paid_amount: bill.amount,
      payment_status: "paid",
      member_ids: bill.members.map((member) => member.id),
      members: bill.members.map((member) => {
        const isPayer = member.id === bill.paid_by_id
        return {
          ...member,
          options: member.options ?? null,
          paid_amount: isPayer ? member.amount : 0,
          payment_received: false,
          payment_sent: isPayer,
        }
      }),
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    }

    createBill(billData, {
      onSuccess: (data) => {
        setBill({
          ...defaultBill,
          group_id: searchParams.get("group") ?? "",
        })
        if (data) {
          navigate(`/groups/${billData.group_id}/bills/${data}`, {
            replace: true,
          })
        }
      },
    })
  }

  const handleNext = () => {
    if (!isLastStep) {
      setCurrentStep((prev) => prev + 1)
    }
  }

  const handleBack = () => {
    if (!isFirstStep) {
      setCurrentStep((prev) => prev - 1)
    }
  }

  const isNextAvailable =
    !isLastStep &&
    bill.amount > 0 &&
    bill.group_id.trim().length &&
    bill.name.trim().length

  return (
    <div className="flex min-h-full w-full flex-col items-center gap-4 pb-12">
      {isPending && (
        <div className="fixed top-0 left-0 z-20 flex h-full w-full flex-1 flex-col items-center justify-center bg-background/10 backdrop-blur-xs">
          <SpinnerIcon size={40} className="animate-spin text-primary" />
          <p className="animate-pulse text-primary">Creating bill...</p>
        </div>
      )}
      <PageHeader header="Add Bill" />

      {/* Stepper */}
      <header
        className={cn(
          "flex w-full items-center justify-around pt-4 transition-all",
          currentStep === 3 && "pt-0"
        )}
      >
        {stepMap.map(({ label, icon: Icon, step }) => {
          const isActive = step === currentStep
          const isCompleted = step < currentStep

          return (
            <div
              key={label}
              className="relative flex flex-1 flex-col items-center gap-2"
            >
              {/* Step Icon */}
              <div
                className={`relative z-10 flex size-8 items-center justify-center rounded-full transition-colors ${
                  isActive
                    ? "bg-white text-primary"
                    : isCompleted
                      ? "bg-white text-primary"
                      : "bg-white/20 text-white/50"
                }`}
              >
                {isCompleted ? (
                  <CheckIcon size={18} weight="bold" />
                ) : (
                  <Icon size={20} weight="duotone" />
                )}
              </div>

              <p
                className={`text-xs transition-colors ${
                  isActive
                    ? "font-semibold text-white"
                    : isCompleted
                      ? "text-violet-300"
                      : "text-white/50"
                }`}
              >
                {label}
              </p>
            </div>
          )
        })}
      </header>

      {/* Current Step */}
      <form className="w-full flex-1">
        {currentStep === 1 ? (
          <Details bill={bill} setBill={setBill} />
        ) : currentStep === 2 ? (
          <Split bill={bill} setBill={setBill} members={members} />
        ) : (
          <Review bill={bill} members={members} />
        )}
      </form>

      {/* Navigation */}
      <footer className="fixed bottom-4 flex w-full gap-3 px-4">
        {!isFirstStep && (
          <Button
            className="flex-1 rounded-full"
            size="lg"
            variant="outline"
            disabled={isPending}
            onClick={handleBack}
          >
            Back
          </Button>
        )}
        <Button
          className="flex-1 rounded-full"
          size="lg"
          disabled={isLastStep && isPending && !isNextAvailable}
          onClick={isLastStep ? handleCreateBill : handleNext}
        >
          {isPending && <SpinnerIcon className="animate-spin" />}
          {isLastStep ? "Create Bill" : "Next"}
        </Button>
      </footer>
    </div>
  )
}

export default BillsCreate
