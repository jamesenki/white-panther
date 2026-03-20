import React from 'react'
import { View, Text, StyleSheet } from 'react-native'

interface ProgressStepsProps {
  currentStep: number
  totalSteps: number
  labels?: string[]
}

export function ProgressSteps({ currentStep, totalSteps, labels }: ProgressStepsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.stepsRow}>
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNumber = index + 1
          const isCompleted = stepNumber < currentStep
          const isCurrent = stepNumber === currentStep
          const isUpcoming = stepNumber > currentStep

          return (
            <React.Fragment key={index}>
              {/* Step circle */}
              <View
                style={[
                  styles.stepCircle,
                  isCompleted && styles.stepCompleted,
                  isCurrent && styles.stepCurrent,
                  isUpcoming && styles.stepUpcoming,
                ]}
              >
                {isCompleted ? (
                  <Text style={styles.checkmark}>✓</Text>
                ) : (
                  <Text
                    style={[
                      styles.stepNumber,
                      isCurrent && styles.stepNumberCurrent,
                      isUpcoming && styles.stepNumberUpcoming,
                    ]}
                  >
                    {stepNumber}
                  </Text>
                )}
              </View>

              {/* Connector line (except after last step) */}
              {index < totalSteps - 1 && (
                <View
                  style={[
                    styles.connector,
                    stepNumber < currentStep && styles.connectorCompleted,
                  ]}
                />
              )}
            </React.Fragment>
          )
        })}
      </View>

      {/* Step labels */}
      {labels && labels.length === totalSteps && (
        <View style={styles.labelsRow}>
          {labels.map((label, index) => {
            const stepNumber = index + 1
            const isCurrent = stepNumber === currentStep

            return (
              <Text
                key={index}
                style={[
                  styles.label,
                  isCurrent && styles.labelCurrent,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            )
          })}
        </View>
      )}

      {/* Progress text */}
      <Text style={styles.progressText}>
        Step {currentStep} of {totalSteps}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCompleted: {
    backgroundColor: '#10B981',
  },
  stepCurrent: {
    backgroundColor: '#000',
  },
  stepUpcoming: {
    backgroundColor: '#e5e7eb',
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
  },
  stepNumberCurrent: {
    color: '#fff',
  },
  stepNumberUpcoming: {
    color: '#9ca3af',
  },
  connector: {
    width: 40,
    height: 3,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 4,
  },
  connectorCompleted: {
    backgroundColor: '#10B981',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 0,
  },
  label: {
    flex: 1,
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
  },
  labelCurrent: {
    color: '#000',
    fontWeight: '600',
  },
  progressText: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
})
