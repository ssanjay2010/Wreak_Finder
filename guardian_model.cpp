// guardian_model.cpp
#include "guardian_model.h"

int predict(float f[10])
{
    float accMagnitude  = f[6];
    float gyroMagnitude = f[7];
    float roll          = f[8];
    float pitch         = f[9];

    if (gyroMagnitude <= 42.77)
    {
        if (accMagnitude <= 1.27)
        {
            if (pitch <= -15.11)
                return 1;
            else
            {
                if (pitch <= 11.40)
                    return 0;
                else
                    return 1;
            }
        }
        else
            return 1;
    }
    else
    {
        if (accMagnitude <= 2.39)
        {
            if (gyroMagnitude <= 209.16)
            {
                if (accMagnitude <= 0.95)
                    return 0;
                else
                {
                    if (gyroMagnitude <= 44.24)
                    {
                        if (accMagnitude <= 1.20)
                            return 0;
                        else
                            return 1;
                    }
                    else
                        return 1;
                }
            }
            else
                return 2;
        }
        else
        {
            if (accMagnitude <= 2.44)
            {
                if (roll <= -46.51)
                    return 2;
                else
                    return 1;
            }
            else
                return 2;
        }
    }
}
