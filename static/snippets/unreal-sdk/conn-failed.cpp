// LanternGameInstance.h
void WatchConnectFailures();

UFUNCTION()
void HandleConnectFailed(const FCrowdyConnectFailure& Failure);

// LanternGameInstance.cpp
void ULanternGameInstance::WatchConnectFailures()
{
	GetSubsystem<UCrowdySDKSubsystem>()->OnConnectFailed.AddDynamic(this, &ULanternGameInstance::HandleConnectFailed);
}

void ULanternGameInstance::HandleConnectFailed(const FCrowdyConnectFailure& Failure)
{
	// Message is for the player; after a server refusal the SDK connects again by itself, after any wait named.
	if (Failure.bPlatformBusy)
	{
		UE_LOG(LogTemp, Warning, TEXT("The platform is busy. Trying again %s."), *(Failure.RetryAfterMs > 0 ? FString::Printf(TEXT("in %d ms"), Failure.RetryAfterMs) : FString(TEXT("now"))));
		return;
	}
	UE_LOG(LogTemp, Warning, TEXT("Could not connect: %s"), *Failure.Message);
}
