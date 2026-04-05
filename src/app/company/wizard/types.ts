export type WizardStepProps = {
  company: Record<string, any>;
  initialBranch: Record<string, any>;
  onNext: () => void;
  onPrev?: () => void;
  onFinish: () => void;
  isLast?: boolean;
  loading?: boolean;
};
