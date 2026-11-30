// LanternGameInstance.h
#include "Subsystem/CrowdyGameSession.h"

void WatchPresence();

UFUNCTION()
void HandlePresenceChanged(bool bPresent, int64 ChunkX, int64 ChunkY, int64 ChunkZ, ECrowdyPresenceChange Reason);

// LanternGameInstance.cpp
void ULanternGameInstance::WatchPresence()
{
	GetSubsystem<UCrowdyGameSession>()->OnPresenceChanged.AddDynamic(this, &ULanternGameInstance::HandlePresenceChanged);
}

void ULanternGameInstance::HandlePresenceChanged(bool bPresent, int64 ChunkX, int64 ChunkY, int64 ChunkZ, ECrowdyPresenceChange Reason)
{
	// The refusal behind this arrives unsigned: show a notice, never send the player away on it.
	if (bPresent)
	{
		UE_LOG(LogTemp, Log, TEXT("The not-seen notice is cleared."));
		return;
	}
	UE_LOG(LogTemp, Warning, TEXT("You cannot be seen here (chunk %lld, %lld, %lld)."), ChunkX, ChunkY, ChunkZ);
}
